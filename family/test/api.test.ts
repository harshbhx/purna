// Purna Family API against the real Worker and a local D1 (docs/06-TESTING.md §3).

import { env, exports } from "cloudflare:workers";
import { describe, expect, it, vi } from "vitest";
import { handleApi, type Env } from "../src/api";
import { normalizePairCode, PAIR_ALPHABET, newPairCode, newSecret, shownPairCode } from "../src/lib/crypto";
import { call, check, deviceId, paired, session } from "./helpers";

type J = Record<string, any>;
const body = async (r: Response) => (await r.json()) as J;

describe("health and routing", () => {
  it("answers /health by asking the database: whether it's there, and whether anybody's page is in it", async () => {
    const ask = async (more: object = {}) => { const r = await handleApi(new Request("https://purna.byharsh.cv/api/v1/health", { headers: { "cf-connecting-ip": "203.0.113.5" } }), { ...env, ...more } as unknown as Env); return [r.status, await body(r)]; };
    const none = { DB: { prepare: () => env.DB.prepare("SELECT EXISTS (SELECT 1 FROM patients WHERE 0) AS pages") } };
    expect(await ask(none)).toEqual([200, { ok: true, db: "empty", version: "1.0.0" }]);
    await paired();
    expect(await ask()).toEqual([200, { ok: true, db: "ok", version: "1.0.0" }]);
    const wrote = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await ask({ DB: { prepare: () => env.DB.prepare("SELECT 1 FROM no_such_table") } })).toEqual([503, { ok: false, db: "down", version: "1.0.0" }]);
    expect(wrote).toHaveBeenCalledOnce();
    wrote.mockRestore();
    // It also says when nobody can be told apart, because then every limit is off.
    expect((await exports.default.fetch(new Request("https://purna.byharsh.cv/api/v1/health"))).status).toBe(403);
  });

  it("shuts its door when it has to: nothing is read, saved or watched along, and /health isn't well until it's open again", async () => {
    const { dev, key } = await paired(), shut = { ...env, SHUT: "yes" } as unknown as Env, round = session();
    const ask = async (method: string, path: string, b?: unknown) => {
      const r = await handleApi(new Request(`https://purna.byharsh.cv/api/v1${path}`, { method, headers: { "cf-connecting-ip": "203.0.113.5", authorization: `Bearer ${key}`, ...(b ? { "content-type": "application/json" } : {}) }, body: b ? JSON.stringify(b) : undefined }), shut);
      return [r.status, await body(r)] as [number, J];
    };
    for (const [m, p, b] of [["GET", "/me"], ["GET", "/me/all"], ["GET", "/doctor"], ["GET", `/devices/${dev}/next`], ["POST", "/sessions", { deviceId: dev, session: round }], ["POST", "/me/import", { session: round }], ["POST", "/along", {}], ["DELETE", "/me", { confirm: "Papa" }]] as [string, string, unknown?][]) {
      const [status, said] = await ask(m, p, b);
      expect([p, status, said.error.code]).toEqual([p, 503, "shut"]);
    }
    expect(await ask("GET", "/health")).toEqual([503, { ok: false, db: "ok", version: "1.0.0", shut: true }]);
    const me = await body(await call("/api/v1/me", { auth: key }));                  // open again: all still there, and nothing came in
    expect(me.sessions.map((c: J) => c.id)).not.toContain(round.sessionId);
    expect(me.sessions).toHaveLength(1);
  });

  it("404s unknown API routes with a JSON error", async () => {
    const r = await call("/api/v1/nope");
    expect(r.status).toBe(404);
    expect((await body(r)).error.code).toBe("no_route");
  });
});

describe("when something goes wrong on our side", () => {
  it("says so without saying what, and writes down one line, with nothing in it of who asked or what they sent", async () => {
    const wrote = vi.spyOn(console, "error").mockImplementation(() => {}), broken = { prepare: () => { throw new Error("D1_ERROR: no such table"); } };
    const r = await handleApi(new Request("https://purna.byharsh.cv/api/v1/pair", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.77" }, body: JSON.stringify({ code: "7K3 P9W", name: "Ramesh" }) }), { ...env, DB: broken } as unknown as Env);
    expect([r.status, await body(r)]).toEqual([500, { error: { code: "server_error", message: "Something went wrong on our side." } }]);
    expect(wrote.mock.calls).toEqual([["purna-family error", "D1_ERROR: no such table"]]);
    wrote.mockRestore();
  });
});

describe("POST /sessions (from the Lens)", () => {
  it("stores an unlinked session and returns a pairing code valid 72 h, with CORS", async () => {
    const r = await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: session() } });
    expect(r.status).toBe(201);
    expect(r.headers.get("access-control-allow-origin")).toBe("*");
    const b = await body(r);
    expect(b.linked).toBe(false);
    expect(b.pairCode).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{3} [23456789ABCDEFGHJKMNPQRSTUVWXYZ]{3}$/);
    const hours = (Date.parse(b.pairExpiresAt) - Date.now()) / 3600000;
    expect(hours).toBeGreaterThan(71.9);
    expect(hours).toBeLessThanOrEqual(72);
  });

  it("reuses the same code for later sends from the same unpaired device", async () => {
    const dev = deviceId();
    const a = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    const b = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    expect(b.pairCode).toBe(a.pairCode);
  });

  it("gives a fresh code once the old one expired", async () => {
    const dev = deviceId();
    const a = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    await env.DB.prepare("UPDATE devices SET pair_expires_at = 1 WHERE device_id = ?").bind(dev).run();
    const b = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    expect(b.pairCode).toMatch(/^.{3} .{3}$/);
    expect(Date.parse(b.pairExpiresAt)).toBeGreaterThan(Date.now());
    expect(b.pairCode === a.pairCode && Date.parse(b.pairExpiresAt) <= Date.now()).toBe(false);
  });

  it("keeps the round's flower beside its counts, for the family's list", async () => {
    const { key } = await paired(), s = session();
    await call("/api/v1/me/import", { body: { session: s }, auth: key });
    const me = await body(await call("/api/v1/me", { auth: key })), c = me.sessions.find((x: J) => x.id === s.sessionId);
    expect(c.petals).toMatch(/^[01]{6}\/[01]{6}$/);
    const lit = (bits: string) => bits.replace(/0/g, "").length, [left, right] = c.petals.split("/");
    expect([lit(left), lit(right)]).toEqual([c.leftHits, c.rightHits]);
    // A round from before flowers were kept still opens; it just has none.
    await env.DB.prepare("UPDATE sessions SET petals = NULL WHERE id = ?").bind(s.sessionId).run();
    expect((await body(await call("/api/v1/me", { auth: key }))).sessions.find((x: J) => x.id === s.sessionId).petals).toBeNull();
  });

  it("answers only over HTTPS, except on the computer it's being worked on", async () => {
    const at = (origin: string) => exports.default.fetch(new Request(`${origin}/api/v1/health`, { headers: { "cf-connecting-ip": "203.0.113.5" } }));
    expect((await at("http://purna.byharsh.cv")).status).toBe(403);
    expect((await body(await at("http://purna.byharsh.cv"))).error.code).toBe("https_only");
    expect((await at("https://purna.byharsh.cv")).status).toBe(200);
    expect((await at("http://127.0.0.1:8799")).status).toBe(200);
  });

  it("says in the list what was found without a hint, and how and where a round was played", async () => {
    const { key } = await paired(), base = session(), of = async (over: J) => {
      const s = { ...session(), ...over };
      expect((await call("/api/v1/me/import", { body: { session: s }, auth: key })).status).toBe(201);
      return (await body(await call("/api/v1/me", { auth: key }))).sessions.find((c: J) => c.id === s.sessionId);
    };
    const near = (cuedFinds?: { left: number; right: number }) => ({ ...base.near, cuedFinds }), left = base.near.leftHits, right = base.near.rightHits;
    expect(await of({ near: near({ left: 1, right: 2 }), lensVersion: "0.4.0-web" })).toMatchObject({ alone: left - 1, on: "browser", large: false, durationS: base.durationS });
    expect(await of({ near: near({ left: 1, right: 2 }), lensVersion: "0.4.0-webxr", settings: { ...base.settings, side: "R", large: true, adaptiveDelay: true, cueMode: "light" } })).toMatchObject({ alone: right - 2, on: "headset", large: true, adaptive: true, cueMode: "light" });
    // An older round didn't say which finds came after a hint, nor which kind of hint it was, and a check has none.
    expect(await of({ near: near(undefined), lensVersion: "0.1.0", settings: { ...base.settings, cueMode: undefined } })).toMatchObject({ alone: null, on: "glasses", cueMode: "both" });
    const c = check("A");
    await call("/api/v1/me/import", { body: { session: c }, auth: key });
    expect((await body(await call("/api/v1/me", { auth: key }))).sessions.find((x: J) => x.id === c.sessionId).alone).toBeNull();
  });

  it("tells a check apart from practice in the family's list, and turns away one with hints", async () => {
    const { key, firstSessionId } = await paired(), s = check("C");
    expect((await call("/api/v1/me/import", { body: { session: s }, auth: key })).status).toBe(201);
    const { sessions } = await body(await call("/api/v1/me", { auth: key })), by = (id: string) => sessions.find((c: J) => c.id === id);
    expect(by(s.sessionId)).toMatchObject({ check: "C", leftTotal: 10, rightTotal: 10, hints: 0 });
    expect(by(firstSessionId).check).toBeNull();
    for (const bad of [{ ...check(), settings: { ...s.settings, check: "E" } }, { ...check(), cues: { ...s.cues, hint1: 1 } }]) {
      expect((await call("/api/v1/me/import", { body: { session: bad }, auth: key })).status).toBe(400);
    }
  });

  it("is idempotent for a resend of the same session", async () => {
    const dev = deviceId();
    const s = session();
    expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: s } })).status).toBe(201);
    expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: s } })).status).toBe(200);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE id = ?").bind(s.sessionId).first<{ n: number }>();
    expect(n!.n).toBe(1);
  });

  it("refuses a session id that belongs to another device", async () => {
    const s = session(), send = (deviceId: string, more = {}) => call("/api/v1/sessions", { body: { deviceId, session: { ...s, ...more } } });
    await send(deviceId());
    expect((await send(deviceId(), { summary: "Found 1 of 6." })).status).toBe(409);       // another round under the same name
    // Once it's on somebody's page, nobody else gets it, word for word or not.
    const { dev, key, firstSessionId } = await paired(), mine = (await body(await call(`/api/v1/me/sessions/${firstSessionId}`, { auth: key }))).session;
    expect((await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: mine } })).status).toBe(409);
    expect((await send(dev)).status).toBe(409);
  });

  it("a browser's first save that was cut off before it paired is finished by trying again, as another device", async () => {
    const s = session(), send = () => call("/api/v1/sessions", { body: { deviceId: deviceId(), session: s } });
    expect((await send()).status).toBe(201);                       // and here the internet went away (lib/unsent.ts, makePage)
    const again = await send(), { pairCode } = await body(again);
    expect(again.status).toBe(200);
    const { familyKey } = await body(await call("/api/v1/pair", { body: { code: pairCode, name: "Papa" } }));
    expect((await body(await call("/api/v1/me", { auth: familyKey }))).sessions.map((c: J) => c.id)).toEqual([s.sessionId]);
  });

  it("answers the CORS preflight", async () => {
    const r = await call("/api/v1/sessions", { method: "OPTIONS" });
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-methods")).toContain("POST");
  });

  const bad: [string, (s: J) => void][] = [
    ["wrong schema", (s) => (s.schema = "purna.session.v0")],
    ["bad preset", (s) => (s.settings.preset = "extreme")],
    ["bad date", (s) => (s.startedAt = "yesterday")],
    ["string where a number goes", (s) => (s.near.leftHits = "9")],
    ["hits above total", (s) => (s.near.leftHits = 99)],
    ["coc out of range", (s) => (s.near.coc = 3)],
    ["too many diyas", (s) => (s.near.items = Array.from({ length: 65 }, (_, i) => ({ id: i, x: 0, u: 0, kind: "whole", chip: null, side: "L" })))],
    ["too many pinches", (s) => (s.near.events = Array.from({ length: 601 }, () => ({ t: 1, id: 0, r: "lit", yaw: 0 })))],
    ["long string", (s) => (s.summary = "x".repeat(301))],
    ["bad event result", (s) => (s.near.events = [{ t: 1, id: 0, r: "boom", yaw: 0 }])],
    ["bad session id", (s) => (s.sessionId = "../../etc")],
    ["empty summary", (s) => (s.summary = "  ")],
  ];
  for (const [label, mutate] of bad) {
    it(`rejects ${label} with 400 and stores nothing`, async () => {
      const s = session() as J;
      mutate(s);
      const r = await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: s } });
      expect(r.status).toBe(400);
      expect((await body(r)).error.code).toBe("bad_session");
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE id = ?").bind(String(s.sessionId)).first<{ n: number }>();
      expect(n!.n).toBe(0);
    });
  }

  it("rejects a bad deviceId, non-JSON, wrong content type and bodies over 64 KB", async () => {
    expect((await call("/api/v1/sessions", { body: { deviceId: "abc", session: session() } })).status).toBe(400);
    expect((await call("/api/v1/sessions", { raw: "{not json" })).status).toBe(400);
    expect((await call("/api/v1/sessions", { raw: "[]" })).status).toBe(400);
    expect((await call("/api/v1/sessions", { raw: "{}", headers: { "content-type": "text/plain" } })).status).toBe(415);
    const big = JSON.stringify({ deviceId: deviceId(), session: session(), pad: "x".repeat(70_000) });
    expect((await call("/api/v1/sessions", { raw: big })).status).toBe(413);
  });
});

describe("pairing", () => {
  it("pairs with a code, links earlier sessions, and later sessions link on arrival", async () => {
    const { dev, key, firstSessionId } = await paired("Papa");
    const later = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    expect(later.linked).toBe(true);
    expect(later.pairCode).toBeUndefined();
    const me = await body(await call("/api/v1/me", { auth: key }));
    expect(me.patient.name).toBe("Papa");
    expect(me.sessions).toHaveLength(2);
    expect(me.sessions.map((s: J) => s.id)).toContain(firstSessionId);
  });

  it("accepts the code typed loosely (lowercase, no space)", async () => {
    const dev = deviceId();
    const { pairCode } = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    const loose = pairCode.replace(" ", "").toLowerCase();
    const r = await call("/api/v1/pair", { body: { code: loose, name: "  Ramesh   Bhai " } });
    expect(r.status).toBe(200);
    expect((await body(r)).patient.name).toBe("Ramesh Bhai");
  });

  it("still takes a code of four from before, and shows the glasses the same one until it runs out", async () => {
    for (const old of ["DIYA-7K3P", "PETAL-9WXD"]) {
      const dev = deviceId(), send = async () => (await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }))).pairCode;
      await send();
      await env.DB.prepare("UPDATE devices SET pair_code = ? WHERE device_id = ?").bind(old, dev).run();
      expect(await send()).toBe(old);
      const r = await call("/api/v1/pair", { body: { code: old, name: "Papa" } });
      expect(r.status).toBe(200);
      expect((await body(r)).patient.name).toBe("Papa");
    }
  });

  it("a second attempt with the same code gets 409 'Already paired'", async () => {
    const { pairCode } = await paired();
    const r = await call("/api/v1/pair", { body: { code: pairCode, name: "Someone" } });
    expect(r.status).toBe(409);
    expect((await body(r)).error.message).toContain("Already paired");
  });

  it("an answer that got lost can be asked for again: the same code with the same key is the same page, once", async () => {
    const dev = deviceId(), key = newSecret(), first = session();
    const { pairCode } = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: first } }));
    const ask = (over: J = {}) => call("/api/v1/pair", { body: { code: pairCode, name: "Papa", key, ...over } });
    // Two windows at the same moment, and once more with another name an hour later.
    const answers = [...(await Promise.all([ask(), ask()])), await ask({ name: "Dad" })];
    expect(answers.map((r) => r.status)).toEqual([200, 200, 200]);
    for (const r of answers) expect(await body(r)).toEqual({ familyKey: key, patient: { name: "Papa" } });
    expect((await body(await call("/api/v1/me", { auth: key }))).sessions.map((c: J) => c.id)).toEqual([first.sessionId]);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM patients WHERE name IN ('Papa', 'Dad') AND id NOT IN (SELECT patient_id FROM sessions WHERE patient_id IS NOT NULL)").first("n")).toBe(0);
    // Whoever hasn't got that key is told what they always were, and a key opens one page.
    for (const other of [undefined, newSecret()]) expect((await ask({ key: other })).status).toBe(409);
    const { pairCode: second } = await body(await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: session() } }));
    expect((await ask({ code: second })).status).toBe(409);
    expect((await call("/api/v1/pair", { body: { code: second, name: "Nani" } })).status).toBe(200);
    for (const bad of ["short", "x".repeat(44), 7, null, "ä".repeat(43)]) expect((await ask({ key: bad })).status).toBe(400);
  });

  it("unknown and expired codes are 404; bad names are 400", async () => {
    for (const code of ["222 222", "PETAL-2222"]) expect((await call("/api/v1/pair", { body: { code, name: "x" } })).status).toBe(404);
    const dev = deviceId();
    const { pairCode } = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    expect((await call("/api/v1/pair", { body: { code: pairCode, name: "" } })).status).toBe(400);
    expect((await call("/api/v1/pair", { body: { code: pairCode, name: "x".repeat(41) } })).status).toBe(400);
    for (const code of ["000 000", "PETAL-0000", "7K3"]) expect((await call("/api/v1/pair", { body: { code, name: "x" } })).status).toBe(400);
    await env.DB.prepare("UPDATE devices SET pair_expires_at = 1 WHERE device_id = ?").bind(dev).run();
    const r = await call("/api/v1/pair", { body: { code: pairCode, name: "Papa" } });
    expect(r.status).toBe(404);
    expect((await body(r)).error.code).toBe("expired_code");
  });

  it("stores only a hash of the family key", async () => {
    const { key } = await paired();
    const row = await env.DB.prepare("SELECT key_hash FROM patients WHERE key_hash = ?").bind(key).first();
    expect(row).toBeNull();
    expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});

describe("family routes", () => {
  it("need a valid key", async () => {
    expect((await call("/api/v1/me")).status).toBe(401);
    expect((await call("/api/v1/me", { auth: "A".repeat(43) })).status).toBe(401);
  });

  it("dashboard cards carry the plain summary and left/right %", async () => {
    const { key } = await paired();
    const me = await body(await call("/api/v1/me", { auth: key }));
    const c = me.sessions[0];
    expect(c.summary).toMatch(/^Found \d+ of \d+ on the left/);
    expect(c.leftPct).toBeCloseTo(c.leftHits / c.leftTotal, 3);
    expect(c).toHaveProperty("maxLeftDeg");
    expect(typeof c.maxRightDeg).toBe("number");
    expect(c.side).toBe("L");
    expect(["fine", "tired", "dizzy", null]).toContain(c.comfort ?? null); // from the check after the session
    expect(c).not.toHaveProperty("json");
  });

  it("keeps a round from a tablet whose clock is years off under the day it arrived", async () => {
    const { key } = await paired(), ahead = { ...session(), startedAt: "2031-01-01T09:00:00.000Z" }, behind = { ...session(), startedAt: "1970-01-01T00:04:00.000Z" }, evening = { ...session(), startedAt: new Date(Date.now() + 14 * 3600e3).toISOString() };
    for (const s of [ahead, behind, evening]) expect((await call("/api/v1/me/import", { auth: key, body: { session: s } })).status).toBe(201);
    const { sessions } = await body(await call("/api/v1/me", { auth: key })), at = (id: string) => sessions.find((c: J) => c.id === id).startedAt;
    for (const s of [ahead, behind]) expect(Math.abs(Date.parse(at(s.sessionId)) - Date.now())).toBeLessThan(60_000);
    expect(at(evening.sessionId)).toBe(evening.startedAt);                       // the other side of the world is less than a day ahead
    // The record says the same as the list, for the therapist and for a copy.
    expect((await body(await call(`/api/v1/me/sessions/${ahead.sessionId}`, { auth: key }))).session.startedAt).toBe(at(ahead.sessionId));
  });

  it("cards say which side a session was set for, read from the stored session", async () => {
    const { dev, key } = await paired();
    const s = session();
    s.sessionId = "s_right_side_1";
    s.settings.side = "R";
    s.comfort = "dizzy";
    expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: s } })).status).toBeLessThan(300);
    const me = await body(await call("/api/v1/me", { auth: key }));
    const c = me.sessions.find((x: { id: string }) => x.id === "s_right_side_1");
    expect(c.side).toBe("R");
    expect(c.comfort).toBe("dizzy");
  });

  it("returns the full session JSON, only for the family's own sessions", async () => {
    const a = await paired("A");
    const b = await paired("B");
    const own = await call(`/api/v1/me/sessions/${a.firstSessionId}`, { auth: a.key });
    expect(own.status).toBe(200);
    expect((await body(own)).session.schema).toBe("purna.session.v1");
    expect((await call(`/api/v1/me/sessions/${a.firstSessionId}`, { auth: b.key })).status).toBe(404);
  });

  it("lists the newest 200 rounds, 100 notes and 90 days, says how many rounds there are, and leaves nothing out of the download", async () => {
    const { key, firstSessionId } = await paired(), { token } = await body(await call("/api/v1/me/shares", { auth: key, body: {} })), numbers = (n: number) => JSON.stringify(Array.from({ length: n }, (_, i) => i + 1));
    const { p } = (await env.DB.prepare("SELECT patient_id AS p FROM sessions WHERE id = ?").bind(firstSessionId).first<{ p: string }>())!, day = (ago: number) => new Date(Date.now() - ago * 86400000).toISOString().slice(0, 10);
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO sessions (id, patient_id, received_at, started_at, preset, left_hits, left_total, right_hits, right_total, coc, hints, max_left_deg, ended_by, summary, json)
        SELECT s.id || '_' || n.value, s.patient_id, s.received_at, strftime('%Y-%m-%dT%H:00:00.000Z', '2026-01-01', '+' || n.value || ' hours'), s.preset, s.left_hits, s.left_total, s.right_hits, s.right_total, s.coc, s.hints, s.max_left_deg, s.ended_by, s.summary, s.json
        FROM sessions s, json_each(?) n WHERE s.id = ?`).bind(numbers(214), firstSessionId),
      env.DB.prepare("INSERT INTO notes (id, patient_id, text, created_at) SELECT ? || value, ?, 'Note ' || value, value FROM json_each(?)").bind(p, p, numbers(130)),
      env.DB.prepare("INSERT INTO noticed (patient_id, day, kind, created_at) VALUES (?, ?, 'pills', 1), (?, ?, 'plate', 1), (?, '2025-02-03', 'person', 1)").bind(p, day(1), p, day(100), p),
    ]);
    const sizes = (x: J) => [x.sessions.length, x.total, x.notes.length, x.noticed.map((d: J) => d.day)];
    const me = await body(await call("/api/v1/me", { auth: key })), all = await body(await call("/api/v1/me/all", { auth: key })), doc = await body(await call("/api/v1/doctor", { auth: token }));
    expect(sizes(me)).toEqual([200, 215, 100, [day(1)]]);
    expect(sizes(doc)).toEqual([200, 215, 100, [day(1)]]);
    expect(sizes(all)).toEqual([215, 215, 130, [day(1), day(100), "2025-02-03"]]);
    // The same page otherwise, and the newest first in both.
    expect(all.sessions.slice(0, 200)).toEqual(me.sessions);
    expect(all.notes[129].text).toBe("Note 1");
    expect((await call(`/api/v1/me/sessions/${all.sessions[214].id}`, { auth: key })).status).toBe(200);
    expect((await call("/api/v1/me/all")).status).toBe(401);
    expect((await call("/api/v1/me/all", { auth: token })).status).toBe(401);
  });

  it("deletes one round, for good and for everyone: only with the family's own key, and nothing else goes with it", async () => {
    const a = await paired("A"), b = await paired("B"), kept = session();
    const drop = (id: string, auth?: string) => call(`/api/v1/me/sessions/${id}`, { method: "DELETE", auth });
    await call("/api/v1/me/import", { auth: a.key, body: { session: kept } });
    const { token } = await body(await call("/api/v1/me/shares", { auth: a.key, body: {} }));
    for (const key of [undefined, b.key, token]) expect((await drop(a.firstSessionId, key)).status).toBe(key === b.key ? 404 : 401);
    expect((await body(await call("/api/v1/me", { auth: a.key }))).sessions).toHaveLength(2);

    expect((await drop(a.firstSessionId, a.key)).status).toBe(204);
    expect((await body(await call("/api/v1/me", { auth: a.key }))).sessions.map((s: J) => s.id)).toEqual([kept.sessionId]);
    expect((await body(await call("/api/v1/doctor", { auth: token }))).sessions.map((s: J) => s.sessionId)).toEqual([kept.sessionId]);
    expect((await call(`/api/v1/me/sessions/${a.firstSessionId}`, { auth: a.key })).status).toBe(404);
    expect((await drop(a.firstSessionId, a.key)).status).toBe(404);
    expect((await body(await call("/api/v1/me", { auth: b.key }))).sessions).toHaveLength(1);
  });

  it("imports a Logger session; a repeat import is a no-op", async () => {
    const { key } = await paired();
    const s = session();
    expect((await call("/api/v1/me/import", { auth: key, body: { session: s } })).status).toBe(201);
    const again = await call("/api/v1/me/import", { auth: key, body: { session: s } });
    expect(again.status).toBe(200);
    expect((await body(again)).duplicate).toBe(true);
    expect((await call("/api/v1/me/import", { auth: key, body: { session: { schema: "nope" } } })).status).toBe(400);
  });
});

describe("doctor link", () => {
  it("lasts 7 days by default, shows every session, and takes notes the family can see", async () => {
    const { key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    const days = (Date.parse(sh.expiresAt) - Date.now()) / 86400000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThanOrEqual(7);

    const d = await call("/api/v1/doctor", { auth: sh.token });
    expect(d.status).toBe(200);
    const doc = await body(d);
    expect(doc.patient).toEqual({ name: "Papa" });
    expect(doc.sessions[0].near.items.length).toBeGreaterThan(0);

    const n = await call("/api/v1/doctor/notes", { auth: sh.token, body: { text: "Good effort. Try hint delay 4 s next week." } });
    expect(n.status).toBe(201);
    const me = await body(await call("/api/v1/me", { auth: key }));
    expect(me.notes[0].text).toBe("Good effort. Try hint delay 4 s next week.");
    expect(me.shares).toHaveLength(1);
  });

  it("can take back a note it wrote, and nobody else's, for as long as it works", async () => {
    const { key } = await paired("Papa"), link = async () => (await body(await call("/api/v1/me/shares", { auth: key, body: {} }))) as { id: string; token: string };
    const [mine, other] = [await link(), await link()], write = async (t: { token: string }, text: string) => (await body(await call("/api/v1/doctor/notes", { auth: t.token, body: { text } }))).id as string;
    const [a, b, c] = [await write(mine, "For somebody else, sorry."), await write(other, "From the other therapist."), await write(mine, "Two rounds on Friday.")], take = (t: string | undefined, id: string) => call(`/api/v1/doctor/notes/${id}`, { method: "DELETE", auth: t });
    expect((await body(await call("/api/v1/doctor", { auth: mine.token }))).notes.map((n: J) => [n.id, n.mine]).sort()).toEqual([[a, true], [b, undefined], [c, true]].sort());
    expect((await take(mine.token, a)).status).toBe(204);
    // Taken back again, because the first answer got lost: it's done, and nobody is told that the note wasn't theirs.
    for (const [t, id, status] of [[mine.token, a, 204], [mine.token, b, 404], [mine.token, "n_none", 404], [key, b, 410], [undefined, b, 401]] as const) expect((await take(t, id)).status, id).toBe(status);
    const me = await body(await call("/api/v1/me", { auth: key }));
    expect(me.notes.map((n: J) => n.text).sort()).toEqual(["From the other therapist.", "Two rounds on Friday."]);
    expect(me.notes[0]).not.toHaveProperty("mine");
    await call(`/api/v1/me/shares/${mine.id}`, { method: "DELETE", auth: key });
    expect((await take(mine.token, c)).status).toBe(410);
  });

  it("can be stopped, and then says so and what to do", async () => {
    const { key } = await paired();
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: { days: 3 } }));
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: key })).status).toBe(204);
    const r = await call("/api/v1/doctor", { auth: sh.token });
    expect(r.status).toBe(410);
    expect((await body(r)).error.message).toBe("This link has stopped working. The family can let it work again on their page, under Therapist, or send you a new one.");
    expect((await call("/api/v1/doctor/notes", { auth: sh.token, body: { text: "hi" } })).status).toBe(410);
  });

  it("expires on time", async () => {
    const { key } = await paired();
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: { days: 1 } }));
    await env.DB.prepare("UPDATE shares SET expires_at = 1 WHERE id = ?").bind(sh.id).run();
    expect((await call("/api/v1/doctor", { auth: sh.token })).status).toBe(410);
  });

  it("works for as long as the family says, up to three months, and longer when they say so later", async () => {
    const { key } = await paired(), left = (x: J) => Math.round((Date.parse(x.expiresAt) - Date.now()) / 86400000);
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: { days: 90 } }));
    expect(left(sh)).toBe(90);
    const week = await body(await call("/api/v1/me/shares", { auth: key, body: {} })), r = await call(`/api/v1/me/shares/${week.id}`, { method: "PATCH", auth: key, body: { days: 37 } });
    expect(r.status).toBe(200);
    expect(left(await body(r))).toBe(37);
    const { expiresAt } = await body(await call("/api/v1/doctor", { auth: week.token }));
    expect(left({ expiresAt })).toBe(37);
  });

  it("works again when the family says so after it ran out, and never after they stopped it", async () => {
    const { key } = await paired(), sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    await env.DB.prepare("UPDATE shares SET expires_at = ? WHERE id = ?").bind(Date.now() - 1000, sh.id).run();
    const me = await body(await call("/api/v1/me", { auth: key }));
    expect([me.shares, me.ended.map((s: { id: string }) => s.id)]).toEqual([[], [sh.id]]);
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "PATCH", auth: key, body: { days: 28 } })).status).toBe(200);
    expect((await call("/api/v1/doctor", { auth: sh.token })).status).toBe(200);
    await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: key });
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "PATCH", auth: key, body: { days: 28 } })).status).toBe(404);
    expect((await call("/api/v1/doctor", { auth: sh.token })).status).toBe(410);
    expect((await body(await call("/api/v1/me", { auth: key }))).ended).toEqual([]);
  });

  it("rejects bad durations, bad notes, and another family's share id", async () => {
    const a = await paired();
    const b = await paired();
    expect((await call("/api/v1/me/shares", { auth: a.key, body: { days: 91 } })).status).toBe(400);
    expect((await call("/api/v1/me/shares", { auth: a.key, body: { days: 2.5 } })).status).toBe(400);
    const sh = await body(await call("/api/v1/me/shares", { auth: a.key, body: {} }));
    expect((await call("/api/v1/doctor/notes", { auth: sh.token, body: { text: "" } })).status).toBe(400);
    expect((await call("/api/v1/doctor/notes", { auth: sh.token, body: { text: "x".repeat(1001) } })).status).toBe(400);
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: b.key })).status).toBe(404);
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "PATCH", auth: b.key, body: { days: 7 } })).status).toBe(404);
    for (const days of [0, 91, "7"]) expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "PATCH", auth: a.key, body: { days } })).status).toBe(400);
  });
});

describe("delete everything", () => {
  it("needs the display name, then removes patient, device, sessions, shares and notes", async () => {
    const { dev, key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    await call("/api/v1/doctor/notes", { auth: sh.token, body: { text: "note" } });

    expect((await call("/api/v1/me", { method: "DELETE", auth: key, body: { confirm: "Mummy" } })).status).toBe(400);
    expect((await call("/api/v1/me", { method: "DELETE", auth: key, body: { confirm: "papa" } })).status).toBe(204);

    expect((await call("/api/v1/me", { auth: key })).status).toBe(401);
    expect((await call("/api/v1/doctor", { auth: sh.token })).status).toBe(410);
    const left = await env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS n FROM devices WHERE device_id = ?").bind(dev),
      env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE device_id = ?").bind(dev),
      env.DB.prepare("SELECT COUNT(*) AS n FROM shares WHERE id = ?").bind(sh.id),
      env.DB.prepare("SELECT COUNT(*) AS n FROM notes WHERE share_id = ?").bind(sh.id),
    ]);
    for (const r of left) expect((r.results[0] as { n: number }).n).toBe(0);

    // The glasses can start again: a new session gets a new code.
    const again = await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } }));
    expect(again.linked).toBe(false);
    expect(again.pairCode).toMatch(/^.{3} .{3}$/);
  });
});

describe("pair codes", () => {
  it("use only the unambiguous alphabet and normalise typed input", () => {
    for (let i = 0; i < 500; i++) {
      const c = newPairCode();
      expect(c).toMatch(/^PETAL-.{6}$/);
      for (const ch of c.slice(6)) expect(PAIR_ALPHABET).toContain(ch);
      // As the glasses show it, and typed back the same way.
      expect(shownPairCode(c)).toBe(`${c.slice(6, 9)} ${c.slice(9)}`);
      expect(normalizePairCode(shownPairCode(c))).toBe(c);
    }
    for (const typed of [" 7k3 p9w ", "7K3P9W", "7k3-p9w", "7k3–p9w", "7k3.p9w", "PETAL-7K3P9W"]) expect(normalizePairCode(typed)).toBe("PETAL-7K3P9W");
    // Until 24 December 2026 they had four, and until that month they began with DIYA.
    expect(normalizePairCode("DIYA-7K3P")).toBe("PETAL-7K3P");
    expect(normalizePairCode("7K3P")).toBe("PETAL-7K3P");
    expect(shownPairCode("PETAL-7K3P")).toBe("PETAL-7K3P");
    for (const wrong of ["PETAL-7K3O", "PETAL-7K3", "7K3 P9", "7K3 P9WX", "7K3 P9O"]) expect(normalizePairCode(wrong)).toBeNull();
  });
});

describe("therapist sets the next session", () => {
  it("the doctor sets a plan; the family and the glasses see it; the next session uses it up", async () => {
    const { dev, key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));

    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toBeNull();
    const set = await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 4 } });
    expect(set.status).toBe(201);
    const plan = (await body(set)).plan;
    expect(plan).toMatchObject({ preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true }); // left, bell and beam, adaptive unless the therapist says otherwise

    const glasses = await call(`/api/v1/devices/${dev}/next`);
    expect(glasses.headers.get("access-control-allow-origin")).toBeNull();       // the glasses aren't a browser, and no website may read it
    expect((await call(`/api/v1/devices/${dev}/next`, { method: "OPTIONS", headers: { origin: "https://elsewhere.example" } })).headers.get("access-control-allow-origin")).toBeNull();
    expect((await body(glasses)).plan).toEqual(plan);
    expect((await body(await call("/api/v1/me", { auth: key }))).plan).toEqual(plan);
    expect((await body(await call("/api/v1/doctor", { auth: sh.token }))).plan).toEqual(plan);

    // Changing it replaces it, including the neglected side.
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "hard", hintDelayS: 10, side: "R" } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toMatchObject({ preset: "hard", hintDelayS: 10, side: "R" });

    // The therapist can choose the beam alone (when a bell might point the wrong way) and a fixed wait.
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "standard", hintDelayS: 6, cueMode: "light", adaptiveDelay: false } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toMatchObject({ cueMode: "light", adaptiveDelay: false, bellVolume: "normal" });
    // Or a softer or louder bell.
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "standard", hintDelayS: 6, bellVolume: "loud" } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toMatchObject({ cueMode: "both", bellVolume: "loud", feedback: "replay" });
    // Simple feedback at the end, and the Challenge level.
    // Something to follow first: only with a side, and silence isn't "no".
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).not.toHaveProperty("follow");
    expect((await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 6, follow: true } })).status).toBe(400);
    for (const follow of [true, false]) {
      await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 6, side: "R", follow } });
      expect((await body(await call("/api/v1/me", { auth: key }))).plan).toMatchObject({ side: "R", follow });
    }
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "challenge", hintDelayS: 10, feedback: "simple" } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toMatchObject({ preset: "challenge", hintDelayS: 10, feedback: "simple" });
    // Or the Dense level, for a finer Centre of Cancellation.
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "dense", hintDelayS: 6 } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toMatchObject({ preset: "dense" });

    await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toBeNull();
    expect((await body(await call("/api/v1/doctor", { auth: sh.token }))).plan).toBeNull();
  });

  it("a round saved from the browser uses the plan up too, unless it was played before the plan was set", async () => {
    const { key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    const at = (ms: number) => ({ ...session(), startedAt: new Date(Date.now() + ms).toISOString() });
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 4 } });
    expect((await call("/api/v1/me/import", { auth: key, body: { session: at(-3600_000) } })).status).toBe(201);
    expect((await body(await call("/api/v1/me", { auth: key }))).plan).toMatchObject({ preset: "easy", hintDelayS: 4 });
    expect((await call("/api/v1/me/import", { auth: key, body: { session: at(1000) } })).status).toBe(201);
    const me = await body(await call("/api/v1/me", { auth: key }));
    expect(me.plan).toBeNull();
    // Each round carries its wait before a hint, so the next automatic one can go on from there.
    expect(me.sessions.map((c: { hintDelayS: number }) => c.hintDelayS)).toEqual(me.sessions.map(() => session().settings.hintDelayS));
  });

  it("waits again when the round that used it is deleted, unless the therapist has chosen something else since", async () => {
    const { dev, key } = await paired("Papa"), sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    const waiting = async () => (await body(await call("/api/v1/me", { auth: key }))).plan, choose = (preset: string) => call("/api/v1/doctor/plan", { auth: sh.token, body: { preset, hintDelayS: 4 } });
    const send = async () => { const s = session(); expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: s } })).status).toBeLessThan(300); return s.sessionId; };
    const drop = async (id: string) => expect((await call(`/api/v1/me/sessions/${id}`, { method: "DELETE", auth: key })).status).toBe(204);
    const plan = (await body(await choose("easy"))).plan;

    const grandchild = await send(), theirs = await send();              // the second round had nothing left to use up
    expect(await waiting()).toBeNull();
    await drop(theirs);
    expect(await waiting()).toBeNull();
    await drop(grandchild);
    expect(await waiting()).toEqual(plan);
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toEqual(plan);

    // Another choice since: the first one doesn't come back over it, waiting or used.
    const first = await send();
    await choose("hard");
    await drop(first);
    expect(await waiting()).toMatchObject({ preset: "hard" });
    const again = await send();
    expect(await waiting()).toBeNull();
    // Nobody else's key brings it back.
    const other = await paired("Nani");
    expect((await call(`/api/v1/me/sessions/${again}`, { method: "DELETE", auth: other.key })).status).toBe(404);
    expect(await waiting()).toBeNull();
  });

  it("can ask for a check, which only a check answers; and a check leaves the practice they chose waiting", async () => {
    const { dev, key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    const send = (s: unknown) => call("/api/v1/sessions", { body: { deviceId: dev, session: s } }), waiting = async () => (await body(await call("/api/v1/me", { auth: key }))).plan;
    const set = await call("/api/v1/doctor/plan", { auth: sh.token, body: { check: true, side: "R", preset: "easy", cueMode: "sound" } });
    expect(set.status).toBe(201);
    expect((await body(set)).plan).toMatchObject({ check: true, side: "R", preset: "dense" });
    expect(await waiting()).toMatchObject({ check: true, side: "R" });
    await send(session());                                         // practice in between
    expect(await waiting()).toMatchObject({ check: true });
    await send(check());
    expect(await waiting()).toBeNull();
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 4 } });
    await call("/api/v1/me/import", { auth: key, body: { session: { ...check(), startedAt: new Date(Date.now() + 1000).toISOString() } } });
    expect(await waiting()).toMatchObject({ preset: "easy", check: false });
    expect((await call("/api/v1/doctor/plan", { auth: sh.token, body: { check: "yes" } })).status).toBe(400);
  });

  it("can be cleared, validates its fields, and needs a live doctor link", async () => {
    const { dev, key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    for (const bad of [{ preset: "extreme", hintDelayS: 6 }, { preset: "easy", hintDelayS: 5 }, { preset: "easy" }, {}, { preset: "easy", hintDelayS: 4, side: "both" },
      { preset: "easy", hintDelayS: 4, cueMode: "loud" }, { preset: "easy", hintDelayS: 4, adaptiveDelay: "yes" },
      { preset: "easy", hintDelayS: 4, bellVolume: "max" }, { preset: "easy", hintDelayS: 4, feedback: "video" }]) {
      expect((await call("/api/v1/doctor/plan", { auth: sh.token, body: bad })).status).toBe(400);
    }
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "standard", hintDelayS: 6 } });
    expect((await call("/api/v1/doctor/plan", { method: "DELETE", auth: sh.token })).status).toBe(200);
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toBeNull();

    await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: key });
    expect((await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 4 } })).status).toBe(410);
    expect((await call("/api/v1/doctor/plan", { body: { preset: "easy", hintDelayS: 4 } })).status).toBe(401);
  });

  it("the glasses get null for an unknown or unpaired device, and 400 for a bad id", async () => {
    expect((await body(await call(`/api/v1/devices/${deviceId()}/next`))).plan).toBeNull();
    const dev = deviceId();
    await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } });
    expect((await body(await call(`/api/v1/devices/${dev}/next`))).plan).toBeNull();
    expect((await call("/api/v1/devices/not-hex/next")).status).toBe(400);
  });

  it("goes with Delete everything", async () => {
    const { key } = await paired("Papa");
    const sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
    await call("/api/v1/doctor/plan", { auth: sh.token, body: { preset: "easy", hintDelayS: 4 } });
    const pid = ((await env.DB.prepare("SELECT patient_id FROM shares WHERE id = ?").bind(sh.id).first()) as { patient_id: string }).patient_id;
    await call("/api/v1/me", { method: "DELETE", auth: key, body: { confirm: "Papa" } });
    expect(await env.DB.prepare("SELECT 1 FROM plans WHERE patient_id = ?").bind(pid).first()).toBeNull();
  });
});

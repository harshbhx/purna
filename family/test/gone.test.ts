// What was deleted stays deleted, also when the whole database has to be put back to an earlier minute (src/lib/gone.ts).
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { cleanup } from "../src/cleanup";
import { again, left, type Gone } from "../src/lib/gone";
import { call, paired, session } from "./helpers";

type J = Record<string, any>;
const body = async (r: Response) => (await r.json()) as J;
const TABLES = ["patients", "devices", "sessions", "shares", "notes", "plans", "noticed"];
const rows = async (table: string) => (await env.DB.prepare(`SELECT * FROM ${table}`).all<Record<string, unknown>>()).results;
/** The database as it is now, and a way back to it: what Cloudflare's Time Travel does. */
async function minute() {
  const then = await Promise.all(TABLES.map(rows));
  return async () => {
    for (const t of TABLES.slice().reverse()) await env.DB.prepare(`DELETE FROM ${t}`).run();
    for (const [i, t] of TABLES.entries()) for (const r of then[i]) { const k = Object.keys(r); await env.DB.prepare(`INSERT INTO ${t} (${k.join(", ")}) VALUES (${k.map(() => "?").join(", ")})`).bind(...Object.values(r)).run(); }
    await env.DB.prepare("DELETE FROM gone").run();
  };
}
const gone = async () => (await env.DB.prepare("SELECT what, id FROM gone").all<Gone>()).results;
const link = async (key: string) => body(await call("/api/v1/me/shares", { auth: key, body: {} }));

describe("what was deleted", () => {
  it("leaves its random name and nothing else, and only when it was theirs to delete", async () => {
    const { dev, key } = await paired("Papa"), other = await paired("Nani"), s = session(), sh = await link(key), was = (await gone()).length;
    await call("/api/v1/sessions", { body: { deviceId: dev, session: s } });
    expect((await call(`/api/v1/me/sessions/${s.sessionId}`, { method: "DELETE", auth: other.key })).status).toBe(404);
    expect((await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: other.key })).status).toBe(404);
    expect((await call("/api/v1/me", { method: "DELETE", auth: key, body: { confirm: "Nani" } })).status).toBe(400);
    expect(await gone()).toHaveLength(was);

    expect((await call(`/api/v1/me/sessions/${s.sessionId}`, { method: "DELETE", auth: key })).status).toBe(204);
    const row = await env.DB.prepare("SELECT * FROM gone WHERE id = ?").bind(s.sessionId).first<J>();
    expect(row).toEqual({ what: "round", id: s.sessionId, at: expect.any(Number) });
  });

  it("goes again after the database has been put back, and nothing else does", async () => {
    const papa = await paired("Papa"), nani = await paired("Nani"), stays = session(), tried = session();
    for (const s of [stays, tried]) await call("/api/v1/sessions", { body: { deviceId: nani.dev, session: s } });
    const [stopped, open] = [await link(nani.key), await link(nani.key)];
    const [bad, good] = [await body(await call("/api/v1/doctor/notes", { auth: open.token, body: { text: "Not for them." } })), await body(await call("/api/v1/doctor/notes", { auth: open.token, body: { text: "Two rounds on Friday." } }))];
    await link(papa.key);
    const back = await minute();

    // What people do that afternoon.
    expect((await call(`/api/v1/me/sessions/${tried.sessionId}`, { method: "DELETE", auth: nani.key })).status).toBe(204);
    expect((await call(`/api/v1/me/shares/${stopped.id}`, { method: "DELETE", auth: nani.key })).status).toBe(204);
    expect((await call(`/api/v1/doctor/notes/${bad.id}`, { method: "DELETE", auth: open.token })).status).toBe(204);
    expect((await call("/api/v1/me", { method: "DELETE", auth: papa.key, body: { confirm: "Papa" } })).status).toBe(204);
    const theirs = await gone();
    expect(theirs.map((g) => g.what).sort()).toEqual(expect.arrayContaining(["link", "note", "page", "round"]));

    // An accident, and the way back to this morning: it has all come back.
    await back();
    expect((await call("/api/v1/me", { auth: papa.key })).status).toBe(200);
    expect((await call("/api/v1/doctor", { auth: stopped.token })).status).toBe(200);
    expect(await env.DB.prepare(left(theirs)).first()).toMatchObject({ page: 1, link: 1, note: 1, round: expect.any(Number) });

    await env.DB.batch(again(theirs).map((sql) => env.DB.prepare(sql)));
    expect(await env.DB.prepare(left(theirs)).first()).toEqual({ page: 0, round: 0, note: 0, link: 0 });
    expect((await call("/api/v1/me", { auth: papa.key })).status).toBe(401);
    expect((await call("/api/v1/doctor", { auth: stopped.token })).status).toBe(410);
    const me = await body(await call("/api/v1/me", { auth: nani.key })), ids = me.sessions.map((c: J) => c.id);
    expect([ids.includes(stays.sessionId), ids.includes(tried.sessionId), me.notes.map((n: J) => n.id)]).toEqual([true, false, [good.id]]);
    expect((await call("/api/v1/doctor", { auth: open.token })).status).toBe(200);
  });

  it("is forgotten after 30 days, when the database can't be put back that far any more", async () => {
    const { key } = await paired("Dada"), sh = await link(key), there = async () => (await gone()).some((g) => g.id === sh.id);
    await call(`/api/v1/me/shares/${sh.id}`, { method: "DELETE", auth: key });
    await cleanup(env, Date.now() + 29 * 864e5);
    expect(await there()).toBe(true);
    expect((await cleanup(env, Date.now() + 31 * 864e5)).gone).toBeGreaterThanOrEqual(1);
    expect(await there()).toBe(false);
  });

  it("never lets a name into the lines that isn't one", () => {
    expect(() => again([{ what: "round", id: "x'; DROP TABLE patients; --" }])).toThrow("Not a name");
    expect(again([{ what: "page", id: "p_1" }, { what: "link", id: "sh_1" }])[0]).toBe("UPDATE shares SET revoked = 1 WHERE id = 'sh_1'");
  });
});

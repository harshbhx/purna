// Two things at the same moment, and answers that get lost on a weak line. Whatever comes of it has to be what would have come of one after
// the other, and what was said has to be true: nothing lost, nothing twice, and never "something went wrong on our side".
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { newSecret } from "../src/lib/crypto";
import { call, deviceId, during, paired, request, session } from "./helpers";

type J = Record<string, any>;
const body = async (r: Response) => (r.status === 204 ? null : ((await r.json()) as J));
const row = (sql: string, ...b: string[]) => env.DB.prepare(sql).bind(...b).first<J>();
const link = async (key: string) => (await body(await call("/api/v1/me/shares", { auth: key, body: {} })))!;
/** Runs `one` with `other` in the middle of it, at every place there is, each time with a page of its own. `at`: just before that question. At
 *  the first it's asked who this is, and nothing has been kept before the third. */
async function everywhere<W>(world: () => Promise<W>, one: (w: W) => Request, other: (w: W) => Request, then: (w: W, a: Response, b: Response, where: string, at: number) => Promise<void>) {
  let at = 0;
  for (;;) {
    const w = await world(), r = await during(++at, () => one(w), () => exports.default.fetch(other(w)));
    if (!r) break;
    await then(w, r.first, r.second, `before question ${at}`, at);
  }
  expect(at).toBeGreaterThan(2);
}

describe("a round that's sent while somebody types the glasses' code", () => {
  const world = async () => { const dev = deviceId(); return { dev, code: (await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } })))!.pairCode as string, next: session() }; };
  type W = Awaited<ReturnType<typeof world>>;
  const send = (w: W) => request("/api/v1/sessions", { body: { deviceId: w.dev, session: w.next } }), type = (w: W) => request("/api/v1/pair", { body: { code: w.code, name: "Nani" } });
  const isThere = async (w: W, sent: Response, typed: Response, where: string) => {
    expect([sent.status, typed.status], where).toEqual([201, 200]);
    const { familyKey } = (await body(typed))!, me = (await body(await call("/api/v1/me", { auth: familyKey })))!;
    expect(me.sessions.map((c: J) => c.id), where).toContain(w.next.sessionId);
  };
  it("is on their page, wherever the two meet", async () => {
    await everywhere(world, send, type, isThere);
    await everywhere(world, type, send, (w, typed, sent, where) => isThere(w, sent, typed, where));
  });
  it("and one that was left on nobody's page by that, from before, gets there when it's sent again", async () => {
    const { dev, key } = await paired(), s = session();
    await call("/api/v1/sessions", { body: { deviceId: dev, session: s } });
    await env.DB.prepare("UPDATE sessions SET patient_id = NULL WHERE id = ?").bind(s.sessionId).run();
    expect(await body(await call("/api/v1/sessions", { body: { deviceId: dev, session: s } }))).toEqual({ sessionId: s.sessionId, linked: true });
    expect((await call(`/api/v1/me/sessions/${s.sessionId}`, { auth: key })).status).toBe(200);
  });
});

describe("the same round, twice at the same moment", () => {
  const world = async () => ({ ...(await paired()), s: session() });
  type W = Awaited<ReturnType<typeof world>>;
  const add = (w: W) => request("/api/v1/me/import", { auth: w.key, body: { session: w.s } }), send = (w: W) => request("/api/v1/sessions", { body: { deviceId: w.dev, session: w.s } });
  it("is kept once, and both hear that it's there", async () => {
    for (const [a, b] of [[add, add], [send, send], [add, send], [send, add]]) {
      await everywhere(world, a, b, async (w, x, y, where) => {
        expect([x.status, y.status].sort(), where).toEqual([200, 201]);
        expect((await row("SELECT COUNT(*) AS n FROM sessions WHERE patient_id = (SELECT patient_id FROM devices WHERE device_id = ?)", w.dev))!.n, where).toBe(2);
      });
    }
  });
  it("from glasses that belong to nobody yet: both show the code that works", async () => {
    const fresh = async () => ({ dev: deviceId(), s: session(), key: "" }), of = (w: { dev: string; s: J }) => request("/api/v1/sessions", { body: { deviceId: w.dev, session: w.s } });
    await everywhere(fresh, of, of, async (w, x, y, where) => {
      const codes = [(await body(x))!.pairCode, (await body(y))!.pairCode];
      expect(codes[0], where).toBe(codes[1]);
      expect((await call("/api/v1/pair", { body: { code: codes[0], name: "Dada" } })).status, where).toBe(200);
      void w;
    });
  });
});

describe("a therapist's link that's stopped while it's used", () => {
  const world = async () => { const p = await paired(); return { ...p, link: await link(p.key) }; };
  type W = Awaited<ReturnType<typeof world>>;
  const plan = { preset: "easy", hintDelayS: 4, side: "L" };
  const uses: Record<string, (w: W) => Request> = {
    "every round": (w) => request("/api/v1/doctor/plan", { auth: w.link.token, body: { ...plan, stands: true } }),
    "the next round": (w) => request("/api/v1/doctor/plan", { auth: w.link.token, body: plan }),
    "how much": (w) => request("/api/v1/doctor/amount", { method: "PUT", auth: w.link.token, body: { minutes: 15, days: 5 } }),
    "a note": (w) => request("/api/v1/doctor/notes", { auth: w.link.token, body: { text: "Mornings are better." } }),
  };
  for (const [what, use] of Object.entries(uses)) it(`${what}: what it says it kept is there, and nothing that lasts outlives the link`, async () => {
    await everywhere(world, use, (w) => request(`/api/v1/me/shares/${w.link.id}`, { method: "DELETE", auth: w.key }), async (w, used, stop, where, at) => {
      expect(stop.status, where).toBe(204);
      const me = (await body(await call("/api/v1/me", { auth: w.key })))!;
      expect([me.standing, me.amount], where).toEqual([null, null]);
      // Stopped before anything was kept: that's what the therapist hears, and nothing has been kept.
      if (at < 3) expect([used.status, me.plan, me.notes], where).toEqual([410, null, []]);
      else expect([200, 201, 410], where).toContain(used.status);
    });
  });
});

describe("a page that's deleted while something is on its way to it", () => {
  const world = async () => { const p = await paired("Papa"); return { ...p, link: await link(p.key) }; };
  type W = Awaited<ReturnType<typeof world>>;
  const day = new Date().toISOString().slice(0, 10);
  const ways: Record<string, [number, (w: W) => Request]> = {
    "a round": [401, (w) => request("/api/v1/me/import", { auth: w.key, body: { session: session() } })],
    "what they noticed": [401, (w) => request("/api/v1/me/noticed", { method: "PUT", auth: w.key, body: { day, kinds: ["plate"] } })],
    "a link": [401, (w) => request("/api/v1/me/shares", { auth: w.key, body: {} })],
    "a note": [410, (w) => request("/api/v1/doctor/notes", { auth: w.link.token, body: { text: "Hello" } })],
    "a choice": [410, (w) => request("/api/v1/doctor/plan", { auth: w.link.token, body: { preset: "easy", hintDelayS: 4 } })],
    "an amount": [410, (w) => request("/api/v1/doctor/amount", { method: "PUT", auth: w.link.token, body: { minutes: 10, days: 3 } })],
  };
  for (const [what, [status, ask]] of Object.entries(ways)) it(`${what}: says that the page is gone, and leaves nothing behind`, async () => {
    await everywhere(world, ask, (w) => request("/api/v1/me", { method: "DELETE", auth: w.key, body: { confirm: "Papa" } }), async (_, a, gone, where, at) => {
      expect(gone.status, where).toBe(204);
      expect(at < 3 ? [status] : [status, 200, 201], where).toContain(a.status);           // from the third on it may have been kept, and gone with the page
      for (const t of ["sessions", "noticed", "shares", "notes", "plans"]) expect((await row(`SELECT COUNT(*) AS n FROM ${t} WHERE patient_id NOT IN (SELECT id FROM patients)`))!.n, `${where}, ${t}`).toBe(0);
    });
  });
  it("a round from its glasses: they're nobody's again, and sending it once more gives a code", async () => {
    const s = session(), w = await world(), r = await during(2, () => request("/api/v1/sessions", { body: { deviceId: w.dev, session: s } }), () => call("/api/v1/me", { method: "DELETE", auth: w.key, body: { confirm: "Papa" } }));
    expect([r!.first.status, r!.second.status]).toEqual([503, 204]);
    expect(await body(await call("/api/v1/sessions", { body: { deviceId: w.dev, session: s } }))).toMatchObject({ linked: false, pairCode: expect.any(String) });
  });
});

describe("an answer that got lost", () => {
  const show = async () => (await body(await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: session() } })))!.pairCode as string;
  const type = (code: string, key?: unknown, name = "Nani") => call("/api/v1/pair", { body: { code, name, key } });
  it("to a code: the page that typed it asks again with the same key, and gets in. Nobody else does", async () => {
    const code = await show(), key = newSecret(), made = await body(await type(code, key));
    expect(made).toEqual({ familyKey: key, patient: { name: "Nani" } });
    expect(await body(await type(code, key, "Naani"))).toEqual(made);
    expect((await call("/api/v1/me", { auth: key })).status).toBe(200);
    for (const other of [undefined, newSecret(), "", 7, null]) expect((await type(code, other)).status).toBe(409);
  });
  it("to a code, asked for again while the first is still on its way: one page, one key", async () => {
    let at = 0;
    for (;;) {
      const code = await show(), key = newSecret(), r = await during(++at, () => request("/api/v1/pair", { body: { code, name: "Nani", key } }), () => type(code, key));
      if (!r) break;
      expect([await body(r.first), await body(r.second)], `before question ${at}`).toEqual(Array(2).fill({ familyKey: key, patient: { name: "Nani" } }));
    }
  });
  it("a key that opens a page already never opens a second one", async () => {
    const { key } = await paired("Papa"), code = await show();
    expect((await type(code, key)).status).toBe(503);
    expect((await body(await call("/api/v1/me", { auth: key })))!.patient.name).toBe("Papa");
    expect((await type(code)).status).toBe(200);
  });
  it("a key that isn't one is passed over, and the page gets one from here", async () => {
    for (const odd of ["short", "x".repeat(44), "é".repeat(43), { a: 1 }]) expect((await body(await type(await show(), odd)))!.familyKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("to a note: the same words again are the same note, and so is the word that it was taken back", async () => {
    const { key } = await paired(), a = await link(key), b = await link(key), say = (token: string, text: string) => call("/api/v1/doctor/notes", { auth: token, body: { text } });
    const first = await say(a.token, "Two rounds on Friday."), again = await say(a.token, "Two rounds on Friday."), { id } = (await body(first))!;
    expect([first.status, again.status, (await body(again))!.id]).toEqual([201, 200, id]);
    expect((await say(a.token, "Three rounds on Friday.")).status).toBe(201);
    expect((await say(b.token, "Two rounds on Friday.")).status).toBe(201);                 // somebody else's words
    const notes = async () => (await body(await call("/api/v1/me", { auth: key })))!.notes.map((n: J) => n.id) as string[];
    expect(await notes()).toHaveLength(3);
    const back = (token: string) => call(`/api/v1/doctor/notes/${id}`, { method: "DELETE", auth: token });
    expect([(await back(b.token)).status, (await back(a.token)).status, (await back(a.token)).status]).toEqual([404, 204, 204]);
    expect((await say(a.token, "Two rounds on Friday.")).status).toBe(201);                 // taken back, and written again
    await env.DB.prepare("UPDATE notes SET created_at = created_at - 700000").run();
    expect((await say(a.token, "Two rounds on Friday.")).status).toBe(201);                 // and again next week
  });

  it("to a first Save that was cut off half way: the round goes on the page that this device has opened since", async () => {
    const s = session(), { key } = await paired(), add = (x: J) => call("/api/v1/me/import", { auth: key, body: { session: x } });
    await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: s } });
    expect((await add({ ...s, summary: "Another round under the same name." })).status).toBe(409);
    expect([(await add(s)).status, (await add(s)).status]).toEqual([201, 200]);
    expect((await call("/api/v1/me/import", { auth: (await paired()).key, body: { session: s } })).status).toBe(409);
  });
});

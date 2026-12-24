// What a therapist sets, and that lasts: a choice for every round, and how much to practise. Most of all what puts it aside.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { cleanup } from "../src/cleanup";
import { sha256 as hashOf } from "../src/lib/crypto";
import { again, LIST, type Gone } from "../src/lib/gone";
import { call, check, paired, sameMinute, session } from "./helpers";

type J = Record<string, any>;
const body = async (r: Response) => (await r.json()) as J, DAY = 86_400_000;
const HARD = { preset: "hard", hintDelayS: 10, side: "R", cueMode: "light" }, EVERY = { ...HARD, stands: true };

/** A family, their therapist's link, and what each of them and the glasses are told. */
async function clinic(name = "Papa") {
  const { dev, key } = await paired(name), sh = await body(await call("/api/v1/me/shares", { auth: key, body: {} }));
  const as = (token: string) => ({ set: async (b: J) => { const r = await call("/api/v1/doctor/plan", { auth: token, body: b }); expect(r.status).toBe(201); return body(r); }, see: async () => body(await call("/api/v1/doctor", { auth: token })) });
  const me = async () => body(await call("/api/v1/me", { auth: key })), glasses = async () => body(await call(`/api/v1/devices/${dev}/next`));
  /** A round from the glasses, just now, felt like this. */
  let n = 0;
  const round = async (more: J = {}) => { const s = session({ comfort: "fine", startedAt: new Date(Date.now() - 600_000 + ++n * 1000).toISOString(), ...more }); expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: s } })).status).toBe(201); return s.sessionId as string; };
  /** What each of them would play next. It has to be the same. */
  const next = async () => { const all = [(await me()).plan, (await glasses()).plan, (await as(sh.token).see()).plan]; expect(all[1]).toEqual(all[0]); expect(all[2]).toEqual(all[0]); return all[0]; };
  const drop = async (id: string) => expect((await call(`/api/v1/me/sessions/${id}`, { method: "DELETE", auth: key })).status).toBe(204);
  return { dev, key, share: sh.id as string, token: sh.token as string, ...as(sh.token), me, glasses, round, next, drop, as };
}
/** As if every round so far had come in this much earlier. */
const longAgo = (key: string, ms: number) => env.DB.prepare("UPDATE sessions SET received_at = received_at - ? WHERE patient_id = (SELECT id FROM patients WHERE key_hash = ?)").bind(ms, key).run();
const wait = () => new Promise((go) => setTimeout(go, 5));

describe("a choice for every round", () => {
  it("is there for round after round, for the family, the glasses and the therapist, until they change it", async () => {
    const c = await clinic(), set = await c.set(EVERY);
    expect(set.plan).toMatchObject({ ...EVERY, check: false, setAt: expect.any(String) });
    expect(set.standing).toEqual(set.plan);
    for (let i = 0; i < 3; i++) { await c.round(); expect(await c.next()).toEqual(set.plan); }
    expect(JSON.stringify([await c.me(), await c.see(), await c.glasses()])).not.toContain(c.share + '"}');       // which link it was is nobody's business
    await c.set({ ...EVERY, preset: "easy", hintDelayS: 4 });
    expect(await c.next()).toMatchObject({ preset: "easy", hintDelayS: 4, stands: true });
    const r = await call("/api/v1/doctor/plan", { method: "DELETE", auth: c.token, body: { stands: true } });
    expect([r.status, await body(r)]).toEqual([200, { plan: null, standing: null }]);
    expect(await c.next()).toBeNull();
  });

  it("lets the one for the next round go first, whichever was set first, and comes after it", async () => {
    for (const first of ["every", "once"]) {
      const c = await clinic(), once = { preset: "easy", hintDelayS: 4 };
      for (const which of first === "every" ? [EVERY, once] : [once, EVERY]) await c.set(which);
      expect(await c.next()).toMatchObject(once);
      expect(await c.next()).not.toHaveProperty("stands");
      expect((await c.see()).standing).toMatchObject(EVERY);
      const theirs = await c.round();
      expect(await c.next()).toMatchObject(EVERY);
      await c.drop(theirs);                                                    // a grandchild's: the one for the next round waits again
      expect(await c.next()).toMatchObject(once);
    }
  });

  it("goes on after a check, which is always for one round", async () => {
    const c = await clinic();
    await c.set(EVERY);
    await c.set({ check: true, side: "R" });
    expect(await c.next()).toMatchObject({ check: true });
    await c.round();                                                           // practice in between
    expect(await c.next()).toMatchObject({ check: true });
    await call("/api/v1/sessions", { body: { deviceId: c.dev, session: check() } });
    expect(await c.next()).toMatchObject(EVERY);
    const refused = await call("/api/v1/doctor/plan", { auth: c.token, body: { check: true, side: "R", stands: true } });
    expect([refused.status, (await body(refused)).error.code]).toEqual([400, "bad_stands"]);
  });

  it("can start each sitting with things to follow, but never without a side", async () => {
    const c = await clinic();
    expect((await call("/api/v1/doctor/plan", { auth: c.token, body: { preset: "easy", hintDelayS: 6, follow: true, stands: true } })).status).toBe(400);
    expect((await call("/api/v1/doctor/plan", { auth: c.token, body: { ...EVERY, stands: "yes" } })).status).toBe(400);
    await c.set({ ...EVERY, follow: true });
    expect(await c.next()).toMatchObject({ side: "R", follow: true });
  });
});

describe("a choice for one round", () => {
  it("is used up by the round it was for, also on a tablet whose clock is hours off, and waits when they played before it was set", async () => {
    const c = await clinic(), HOUR = 3_600_000;
    /** Played so long ago, on a device whose clock is so far behind. */
    const played = async (ago: number, behind: number, now: unknown = new Date(Date.now() - behind).toISOString()) => expect((await call("/api/v1/me/import", { auth: c.key, body: { session: session({ startedAt: new Date(Date.now() - ago - behind).toISOString() }), now } })).status).toBe(201);
    await c.set({ preset: "easy", hintDelayS: 4 });
    await wait();
    await played(2 * HOUR, 0);
    await played(2 * HOUR, 6 * HOUR);
    await played(HOUR, -3 * HOUR);                                             // hours ahead: it says it began in the future
    await played(0, 6 * HOUR, "about six");
    await played(0, 6 * HOUR, null);                                           // a page from before says nothing about its clock
    expect(await c.next()).toMatchObject({ preset: "easy", hintDelayS: 4 });
    await played(0, 6 * HOUR);
    expect(await c.next()).toBeNull();
  });
});

describe("a round that made them dizzy", () => {
  const ways: [string, J][] = [["in the round", { comfort: "dizzy" }], ["in the warm-up", { comfort: "fine", settings: { ...(session() as J).settings, drift: true }, drift: { flickers: 6, hits: 5, misses: 0, s: 70, felt: "dizzy", at: new Date().toISOString() } }]];
  for (const [where, how] of ways) it(`${where} puts it aside, for good, until the therapist has set it again`, async () => {
    const c = await clinic();
    await c.set(EVERY);
    await c.round(how);
    expect(await c.next()).toBeNull();
    expect((await c.see()).standing).toMatchObject({ ...EVERY, aside: true, unwell: true });
    await c.round();
    await c.round();
    expect(await c.next()).toBeNull();                                         // feeling fine again doesn't bring it back by itself
    expect((await c.me()).standing).toMatchObject({ aside: true });
    await wait();
    await c.set(EVERY);
    expect((await c.see()).standing).not.toHaveProperty("aside");
    expect(await c.next()).toMatchObject({ side: "R", stands: true });
  });

  it("on that same day it isn't harder than Purna itself, even when it's been set again; the day after it is what they chose", async () => {
    const c = await clinic(), key = await hashOf(c.key);
    await c.round({ comfort: "dizzy" });
    await wait();
    await c.set(EVERY);
    expect(await c.next()).toMatchObject({ preset: "easy", hintDelayS: 6, side: "R", cueMode: "light", stands: true, eased: true });
    expect((await c.see()).standing).toMatchObject({ ...EVERY, unwell: true });
    await longAgo(key, DAY + 60_000);
    expect(await c.next()).toMatchObject(EVERY);
    expect(await c.next()).not.toHaveProperty("eased");
  });

  it("counts from when it came in: not by a tablet's wrong clock, and not as if the therapist had known of it", async () => {
    const c = await clinic();
    await c.set(EVERY);
    await c.round({ comfort: "dizzy", startedAt: "2019-01-01T08:00:00.000Z" });
    expect(await c.next()).toBeNull();
    // Played before it was set, on a phone without the internet, and sent since.
    const d = await clinic("Nani");
    await d.set(EVERY);
    expect((await call("/api/v1/me/import", { auth: d.key, body: { session: session({ comfort: "dizzy", startedAt: new Date(Date.now() - 3 * 3_600_000).toISOString() }) } })).status).toBe(201);
    expect(await d.next()).toBeNull();
  });

  it("that was somebody else's, and is deleted, never happened", async () => {
    const c = await clinic();
    await c.set(EVERY);
    const theirs = await c.round({ comfort: "dizzy" });
    expect(await c.next()).toBeNull();
    await c.drop(theirs);
    expect(await c.next()).toMatchObject(EVERY);
  });

  it("doesn't put aside what they choose for one round: that's the therapist's answer to it", async () => {
    const c = await clinic();
    await c.set(EVERY);
    await c.round({ comfort: "dizzy" });
    await c.set({ preset: "easy", hintDelayS: 4 });
    expect(await c.next()).toMatchObject({ preset: "easy", hintDelayS: 4 });
    await c.round();
    expect(await c.next()).toBeNull();                                         // and the other one is still aside
  });
});

describe("a day that felt tired", () => {
  it("never makes a round harder than Purna would by itself: a smaller table, more help and no warm-up, and all of it back a day later", async () => {
    const c = await clinic(), s = session() as J;
    await c.set({ ...EVERY, preset: "challenge", follow: true });
    await c.round({ comfort: "tired" });
    expect(await c.next()).toMatchObject({ preset: s.settings.preset, hintDelayS: s.settings.hintDelayS, side: "R", cueMode: "light", follow: false, eased: true, stands: true });
    expect((await c.see()).standing).toMatchObject({ preset: "challenge", hintDelayS: 10, follow: true, unwell: true });
    expect((await c.see()).standing).not.toHaveProperty("aside");
    await c.round();                                                           // the next one felt fine, and it's still the same day
    expect((await c.next()).eased).toBe(true);
    await longAgo(await hashOf(c.key), DAY + 60_000);
    expect(await c.next()).toMatchObject({ preset: "challenge", hintDelayS: 10, follow: true });
  });

  it("leaves one that's easy already as it is", async () => {
    const c = await clinic(), { plan } = await c.set({ preset: "easy", hintDelayS: 4, stands: true });
    await c.round({ comfort: "tired" });
    expect(await c.next()).toEqual(plan);
  });
});

describe("a page or glasses from before", () => {
  it("find in `plan` what they've always read there, and take back the one they show", async () => {
    const c = await clinic(), bare = () => call("/api/v1/doctor/plan", { method: "DELETE", auth: c.token });
    await c.set(EVERY);
    expect(await c.next()).toMatchObject({ preset: "hard", hintDelayS: 10, side: "R", cueMode: "light", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, setAt: expect.stringMatching(/^\d{4}-.*Z$/) });
    await c.set({ preset: "easy", hintDelayS: 4 });
    expect((await body(await bare())).plan).toMatchObject(EVERY);              // it showed the one for the next round, and that's the one that goes
    expect((await body(await bare()))).toEqual({ plan: null, standing: null });
  });
  it("and a new page says which one it means, so a round that was played meanwhile can't cost the therapist the other", async () => {
    const c = await clinic();
    await c.set(EVERY);
    await c.set({ preset: "easy", hintDelayS: 4 });
    await c.round();                                                           // used up while her page still shows it
    await call("/api/v1/doctor/plan", { method: "DELETE", auth: c.token, body: { stands: false } });
    expect(await c.next()).toMatchObject(EVERY);
  });
});

describe("how much to practise", () => {
  const put = (token: string, b: unknown) => call("/api/v1/doctor/amount", { method: "PUT", auth: token, body: b });

  it("is what the therapist said, for them, for the family and in the family's file, until they take it back", async () => {
    const c = await clinic();
    expect([(await c.me()).amount, (await c.see()).amount]).toEqual([null, null]);
    const r = await put(c.token, { minutes: 15, days: 5 }), { amount } = await body(r);
    expect([r.status, amount]).toEqual([200, { minutes: 15, days: 5, setAt: expect.any(String) }]);
    expect([(await c.me()).amount, (await c.see()).amount, (await body(await call("/api/v1/me/all", { auth: c.key }))).amount]).toEqual([amount, amount, amount]);
    expect(await c.glasses()).toEqual({ plan: null, standing: null });         // nothing on the glasses reads it, so they aren't told
    expect((await call("/api/v1/doctor/amount", { method: "DELETE", auth: c.token })).status).toBe(204);
    expect((await c.me()).amount).toBeNull();
  });

  it("takes only amounts that the page offers, from a link that works, ten times a minute", async () => {
    const c = await clinic(), other = await clinic("Nani");
    for (const bad of [{}, { minutes: 15 }, { days: 5 }, { minutes: 12, days: 5 }, { minutes: "15", days: 5 }, { minutes: 15, days: 0 }, { minutes: 15, days: 8 }, { minutes: 15, days: 2.5 }, { minutes: 600, days: 7 }]) expect((await put(c.token, bad)).status).toBe(400);
    expect((await put("x".repeat(43), { minutes: 15, days: 5 })).status).toBe(410);
    expect((await put(c.key, { minutes: 15, days: 5 })).status).toBe(410);     // the family's own key isn't a therapist's
    expect((await c.me()).amount).toBeNull();
    await sameMinute();
    const all = await Promise.all(Array.from({ length: 12 }, () => put(other.token, { minutes: 5, days: 7 })));
    expect(all.filter((r) => r.status === 429)).toHaveLength(2);
    expect((await c.me()).amount).toBeNull();                                  // another family's is another family's
  });
});

describe("the end of it", () => {
  const amount = (token: string) => call("/api/v1/doctor/amount", { method: "PUT", auth: token, body: { minutes: 20, days: 4 } });
  const lasts = async (c: Awaited<ReturnType<typeof clinic>>) => { const m = await c.me(); return [!!m.standing, !!m.amount]; };

  it("goes with Delete everything, and goes again after the database has been put back", async () => {
    const c = await clinic(), row = async () => env.DB.prepare("SELECT standing, amount FROM patients WHERE key_hash = ?").bind(await hashOf(c.key)).first();
    await c.set(EVERY);
    await amount(c.token);
    const was = await env.DB.prepare("SELECT * FROM patients WHERE key_hash = ?").bind(await hashOf(c.key)).first<J>();
    await call("/api/v1/me", { method: "DELETE", auth: c.key, body: { confirm: "Papa" } });
    expect(await row()).toBeNull();
    await env.DB.prepare(`INSERT INTO patients (${Object.keys(was!).join(", ")}) VALUES (${Object.keys(was!).map(() => "?").join(", ")})`).bind(...Object.values(was!)).run();
    expect(await row()).toMatchObject({ standing: expect.stringContaining("hard") });
    await env.DB.batch(again((await env.DB.prepare(LIST).all<Gone>()).results.filter((g) => g.id === was!.id)).map((sql) => env.DB.prepare(sql)));
    expect(await row()).toBeNull();
  });

  it("goes when the family stops the link it was set with, and not with another; and a put-back doesn't bring it back", async () => {
    const c = await clinic(), other = await body(await call("/api/v1/me/shares", { auth: c.key, body: {} })), stop = (id: string) => call(`/api/v1/me/shares/${id}`, { method: "DELETE", auth: c.key });
    await c.set(EVERY);
    await amount(c.token);
    await stop(other.id);
    expect(await lasts(c)).toEqual([true, true]);
    const was = await env.DB.prepare("SELECT standing, amount FROM patients WHERE key_hash = ?").bind(await hashOf(c.key)).first<J>();
    await stop(c.share);
    expect(await lasts(c)).toEqual([false, false]);
    expect((await c.me()).plan).toBeNull();
    // Yesterday's database is back, and then the link is stopped again.
    await env.DB.batch([env.DB.prepare("UPDATE patients SET standing = ?, amount = ? WHERE key_hash = ?").bind(was!.standing, was!.amount, await hashOf(c.key)), env.DB.prepare("UPDATE shares SET revoked = 0 WHERE id = ?").bind(c.share)]);
    expect(await lasts(c)).toEqual([true, true]);
    await env.DB.batch(again([{ what: "link", id: c.share }]).map((sql) => env.DB.prepare(sql)));
    expect(await lasts(c)).toEqual([false, false]);
  });

  it("stays while the link can still come back, and goes with its record 30 days after it ran out", async () => {
    const c = await clinic(), stays = await clinic("Nani");
    for (const x of [c, stays]) { await x.set(EVERY); await amount(x.token); }
    await env.DB.prepare("UPDATE shares SET expires_at = ? WHERE id = ?").bind(Date.now() - 29 * DAY, c.share).run();
    await cleanup(env);
    expect(await lasts(c)).toEqual([true, true]);
    await env.DB.prepare("UPDATE shares SET expires_at = ? WHERE id = ?").bind(Date.now() - 31 * DAY, c.share).run();
    expect((await cleanup(env)).endedLinks).toBeGreaterThanOrEqual(1);
    expect([await lasts(c), await lasts(stays)]).toEqual([[false, false], [true, true]]);
  });
});

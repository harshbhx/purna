// Rate limits: pairing (per caller IP), sessions (per glasses), rounds and links on a family's page (per family), doctor notes
// (per link).
// Each test uses its own IP, device or link, because the limiter's counters last the whole minute.
import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import wrangler from "../wrangler.toml?raw";
import { handleApi, type Env } from "../src/api";
import { callerIp } from "../src/lib/limits";
import { call, deviceId, paired, sameMinute, session } from "./helpers";

beforeEach(() => sameMinute());

/** A new one every time. Picked by chance, two were alike now and then, shared a limit, and a test failed that had nothing wrong with it. */
let given = 0;
const ip = () => `198.18.${given >> 8}.${given++ & 255}`;
const door = (name: string) => env.ROOMS.getByName(name);
/** Forgets the tries of the tests before. */
const openAgain = async () => { for (const n of ["codes of four", "codes of six"]) await runInDurableObject(door(n), (_, s) => s.storage.deleteAll()); };
/** What each limit is, a minute, as it's deployed. */
const readLimits = () => Object.fromEntries([...wrangler.matchAll(/name = "(\w+_LIMIT)"[\s\S]*?limit = (\d+)/g)].map((m) => [m[1], Number(m[2])])) as Record<string, number>;

async function expectSlowDown(r: Response) {
  expect(r.status).toBe(429);
  expect(r.headers.get("retry-after")).toBe("60");
  expect(await r.json()).toEqual({ error: { code: "slow_down", message: "Too many tries in a short time. Wait a minute and try again." } });
}

const NOBODYS = "222 222";
const tryCode = (code: string, headers: Record<string, string> = {}) => call("/api/v1/pair", { body: { code, name: "Papa" }, headers });
const from = (address: string) => ({ "cf-connecting-ip": address });
/** Glasses nobody has paired yet, and the code they show. `minutes`: how long ago it was given out. */
async function glasses(minutes = 0) {
  const dev = deviceId(), sent = await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } });
  if (minutes) await env.DB.prepare("UPDATE devices SET pair_expires_at = pair_expires_at - ? WHERE device_id = ?").bind(minutes * 60_000, dev).run();
  return { dev, code: ((await sent.json()) as { pairCode: string }).pairCode };
}

describe("Pairing limit", () => {
  beforeEach(openAgain);

  it("allows 20 tries a minute from one IP, then slows that IP down, and only that IP", async () => {
    const a = ip();
    let b = ip();
    while (b === a) b = ip();
    for (let i = 0; i < 20; i++) expect((await tryCode(NOBODYS, from(a))).status).toBe(404);
    await expectSlowDown(await tryCode(NOBODYS, from(a)));
    expect((await tryCode(NOBODYS, from(b))).status).toBe(404);
  });

  it("counts a whole IPv6 network as one caller, however its addresses are written", async () => {
    const net = `2001:db8:${Math.floor(Math.random() * 0xffff).toString(16)}:7`;
    for (let i = 0; i < 20; i++) expect((await tryCode(NOBODYS, from(`${net}:${i.toString(16)}::${i + 1}`))).status).toBe(404);
    await expectSlowDown(await tryCode(NOBODYS, from(`${net}:dead:beef:0:1`)));
    expect((await tryCode(NOBODYS, from(net.replace(/7$/, "8") + "::1"))).status).toBe(404);
    const at = (address: string) => callerIp(new Request("https://purna.byharsh.cv/", { headers: from(address) }));
    expect(["2001:db8::1", "2001:DB8:0:0:9::1", "2001:0db8:0000:0000:1:2:3:4", "::1", "::ffff:203.0.113.9", "203.0.113.9"].map(at)).toEqual(["2001:db8:0:0::/64", "2001:db8:0:0::/64", "2001:db8:0:0::/64", "0:0:0:0::/64", "203.0.113.9", "203.0.113.9"]);
  });

  it("counts nobody on the computer it's being worked on, where every family of a browser test is one caller", () => {
    for (const at of ["http://localhost:8799/", "http://127.0.0.1:8799/"]) expect(callerIp(new Request(at, { headers: from("127.0.0.1") }))).toBeNull();
  });

  it("checks the limit before reading the body, so a flood of junk is slowed down too", async () => {
    const a = ip();
    for (let i = 0; i < 20; i++) await call("/api/v1/pair", { raw: "not json", headers: from(a) });
    await expectSlowDown(await call("/api/v1/pair", { raw: "not json", headers: from(a) }));
  });

  it("a slowed-down IP can't pair even with a real code, and the code still works from elsewhere", async () => {
    const a = ip(), { code } = await glasses();
    for (let i = 0; i < 20; i++) await tryCode(NOBODYS, from(a));
    await expectSlowDown(await tryCode(code, from(a)));
    expect((await tryCode(code, from("203.0.113.9"))).status).toBe(200);
  });
});

describe("Guessing codes, from any number of addresses", () => {
  beforeEach(openAgain);
  const many = async (code: string, n: number) => { const all = await Promise.all(Array.from({ length: n }, () => tryCode(code))); return all.map((r) => r.status); };
  async function expectShut(r: Response) {
    expect([r.status, r.headers.get("retry-after")]).toEqual([429, "3600"]);
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe("many_wrong");
  }

  it("ends after 300 wrong ones, even when they all come at once, and then says the same to a right one", async () => {
    const [{ code: older }, { code: new_ }, { code: wrongLater }] = [await glasses(30), await glasses(), await glasses(30)];
    const got = await many(NOBODYS, 320);
    expect([got.filter((s) => s === 404).length, got.filter((s) => s === 429).length]).toEqual([300, 20]);
    await expectShut(await tryCode(NOBODYS));
    await expectShut(await tryCode(older));
    // Whoever was given a code just now isn't kept waiting by somebody else's guessing.
    expect((await tryCode(new_)).status).toBe(200);
    await expectShut(await tryCode(new_));                          // used up, and that isn't told either
    // An hour later nothing is left of it.
    expect(await runDurableObjectAlarm(door("codes of six"))).toBe(true);
    expect((await tryCode(older)).status).toBe(200);
    expect((await tryCode(wrongLater.replace(/.$/, (c) => (c === "2" ? "3" : "2")))).status).toBe(404);
  });

  it("nobody can shut it alone: one address gets fewer tries in ten minutes than it takes", async () => {
    const { PAIR_LIMIT } = readLimits();
    expect(PAIR_LIMIT * 10).toBeLessThanOrEqual(200);
    await many(NOBODYS, PAIR_LIMIT * 10);
    expect((await tryCode((await glasses(30)).code)).status).toBe(200);
  });

  it("the older codes of four are watched more closely, by themselves", async () => {
    const { dev } = await glasses(30), { code } = await glasses(30);
    await env.DB.prepare("UPDATE devices SET pair_code = 'PETAL-7K3P' WHERE device_id = ?").bind(dev).run();
    expect((await many("PETAL-2222", 12)).filter((s) => s === 404)).toHaveLength(10);
    await expectShut(await tryCode("PETAL-7K3P"));
    expect((await tryCode(code)).status).toBe(200);
    await openAgain();
    expect((await tryCode("7k3p")).status).toBe(200);
  });

  it("no answer when the tries can't be counted, except for a code that was given out just now", async () => {
    const { code } = await glasses(), { code: older } = await glasses(30), rooms = { getByName: () => ({ another: () => Promise.reject(new Error("gone")) }) };
    const at = (c: string) => handleApi(new Request("https://purna.byharsh.cv/api/v1/pair", { method: "POST", headers: { "content-type": "application/json", ...from(ip()) }, body: JSON.stringify({ code: c, name: "Papa" }) }), { ...env, ROOMS: rooms } as unknown as Env);
    expect([(await at(NOBODYS)).status, (await at(older)).status, (await at(code)).status]).toEqual([503, 503, 200]);
  });
});

describe("Session limit", () => {
  it("takes 20 sessions a minute from one pair of glasses, then answers 429 with CORS, and other glasses are unaffected", async () => {
    const dev = deviceId();
    for (let i = 0; i < 20; i++) {
      const r = await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } });
      expect(r.status).toBe(201);
    }
    const r = await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } });
    expect(r.headers.get("access-control-allow-origin")).toBe("*");
    await expectSlowDown(r);
    const other = await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: session() } });
    expect(other.status).toBe(201);
  });
});

describe("What glasses may ask and send", () => {
  it("asking for the next round has a count of its own, so it can't use up the uploads", async () => {
    const { dev } = await paired();
    for (let i = 0; i < 20; i++) expect((await call(`/api/v1/devices/${dev}/next`)).status).toBe(200);
    await expectSlowDown(await call(`/api/v1/devices/${dev}/next`));
    expect((await call("/api/v1/sessions", { body: { deviceId: dev, session: session() } })).status).toBe(201);
  });

  it("new glasses are made up for free, so those without a family are counted by where they come from too", async () => {
    const a = ip(), { dev } = await paired(), send = (deviceId: string) => call("/api/v1/sessions", { body: { deviceId, session: session() }, headers: from(a) });
    for (let i = 0; i < 20; i++) expect((await send(deviceId())).status).toBe(201);
    const refused = deviceId();
    await expectSlowDown(await send(refused));
    expect(await env.DB.prepare("SELECT 1 FROM devices WHERE device_id = ?").bind(refused).first()).toBeNull();
    expect((await send(dev)).status).toBe(201);                     // a family's own glasses go on
    expect((await call("/api/v1/sessions", { body: { deviceId: deviceId(), session: session() } })).status).toBe(201);
  });
});

describe("Without Cloudflare in front", () => {
  const upgrade = { upgrade: "websocket", connection: "Upgrade" };
  const asks: [string, string, RequestInit][] = [
    ["pairing", "/api/v1/pair", { method: "POST", body: JSON.stringify({ code: NOBODYS, name: "Papa" }) }],
    ["a round from new glasses", "/api/v1/sessions", { method: "POST", body: JSON.stringify({ deviceId: "ab".repeat(16), session: session() }) }],
    ["the email list", "/api/v1/notify", { method: "POST", body: JSON.stringify({ email: "a@example.com", device: "quest" }) }],
    ["a report about a headset", "/api/v1/headsets", { method: "POST", body: "{}" }],
    ["a room", "/api/v1/along", { method: "POST" }],
    ["letters", "/api/v1/along/ABCDEF", { headers: upgrade }],
  ];
  it.each(asks)("nobody can be counted, so it isn't answered: %s", async (_, path, init) => {
    const at = (origin: string) => exports.default.fetch(new Request(origin + path, { ...init, headers: { "content-type": "application/json", ...(init.headers as Record<string, string>) } }));
    const r = await at("https://purna.example");
    expect([r.status, ((await r.json()) as { error: { code: string } }).error.code]).toEqual([403, "no_address"]);
    // On the computer it's being worked on there's nobody to count.
    expect((await at("http://localhost:8799")).status).not.toBe(403);
  });
});

describe("Limits on one family's page", () => {
  it("takes 20 rounds a minute and 10 new links, then slows that family down, and only that family", async () => {
    const [{ key }, { key: other }] = [await paired("Papa"), await paired("Ba")];
    for (let i = 0; i < 20; i++) expect((await call("/api/v1/me/import", { body: { session: session() }, auth: key })).status).toBe(201);
    await expectSlowDown(await call("/api/v1/me/import", { body: { session: session() }, auth: key }));
    expect((await call("/api/v1/me/import", { body: { session: session() }, auth: other })).status).toBe(201);
    for (let i = 0; i < 10; i++) expect((await call("/api/v1/me/shares", { body: { days: 7 }, auth: key })).status).toBe(201);
    await expectSlowDown(await call("/api/v1/me/shares", { body: { days: 7 }, auth: key }));
    // A key nobody has is turned away before anything is counted.
    expect((await call("/api/v1/me/import", { body: { session: session() }, auth: "z".repeat(43) })).status).toBe(401);
  });
});

describe("What a family noticed", () => {
  it("two of them, tapping through yesterday and today and changing their mind, are never told to wait: every tap is a request", async () => {
    const { key } = await paired("Ba"), day = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), kinds = ["plate", "bumped", "person", "dressing", "reading", "pills"];
    for (const d of [day(1), day(0)]) for (const n of [1, 2, 3, 4, 5, 6, 5, 6]) expect((await call("/api/v1/me/noticed", { method: "PUT", auth: key, body: { day: d, kinds: kinds.slice(0, n) } })).status).toBe(200);
  });
});

describe("Doctor note limit", () => {
  async function share(key: string) {
    const r = await call("/api/v1/me/shares", { body: { days: 7 }, auth: key });
    return ((await r.json()) as { token: string }).token;
  }

  it("takes 10 notes a minute per link, then 429, and a second link is unaffected", async () => {
    const { key } = await paired("Ba");
    const t1 = await share(key);
    const t2 = await share(key);
    for (let i = 0; i < 10; i++) {
      const r = await call("/api/v1/doctor/notes", { body: { text: `Note ${i}` }, auth: t1 });
      expect(r.status).toBe(201);
    }
    await expectSlowDown(await call("/api/v1/doctor/notes", { body: { text: "One more" }, auth: t1 }));
    expect((await call("/api/v1/doctor/notes", { body: { text: "From the other link" }, auth: t2 })).status).toBe(201);
    const me = (await (await call("/api/v1/me", { auth: key })).json()) as { notes: unknown[] };
    expect(me.notes).toHaveLength(11);
  });

  it("a link that doesn't exist is refused as expired, before anything is counted", async () => {
    const r = await call("/api/v1/doctor/notes", { body: { text: "hi" }, auth: "z".repeat(43) });
    expect(r.status).toBe(410);
  });
});

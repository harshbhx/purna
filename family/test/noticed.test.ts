// What the family noticed at home: one set per day, saved with the family key, read by the family and by the therapist's link.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { sha256 } from "../src/lib/crypto";
import { NOTICED } from "../src/lib/validate";
import { call, paired, sameMinute } from "./helpers";

type J = Record<string, any>;
const body = async (r: Response) => (await r.json()) as J;
const DAY = 86400000;
/** A calendar day, counted from today in UTC, the way the server counts. */
const day = (from: number) => new Date(Date.now() + from * DAY).toISOString().slice(0, 10);
const put = (key: string | undefined, b: unknown) => call("/api/v1/me/noticed", { method: "PUT", auth: key, body: b });
const mine = async (key: string) => (await body(await call("/api/v1/me", { auth: key }))).noticed;
const idOf = async (key: string) => (await env.DB.prepare("SELECT id FROM patients WHERE key_hash = ?").bind(await sha256(key)).first<{ id: string }>())!.id;
async function shareOf(key: string): Promise<string> {
  return (await body(await call("/api/v1/me/shares", { body: { days: 7 }, auth: key }))).token;
}

describe("PUT /me/noticed", () => {
  it("starts empty, keeps one set per day, and gives it back in a fixed order, newest day first", async () => {
    const { key } = await paired();
    expect(await mine(key)).toEqual([]);
    const r = await put(key, { day: day(-2), kinds: ["pills", "plate"] });
    expect(r.status).toBe(200);
    expect(await body(r)).toEqual({ day: day(-2), kinds: ["plate", "pills"] });
    await put(key, { day: day(0), kinds: ["bumped"] });
    await put(key, { day: day(-1), kinds: ["none"] });
    expect(await mine(key)).toEqual([
      { day: day(0), kinds: ["bumped"] }, { day: day(-1), kinds: ["none"] }, { day: day(-2), kinds: ["plate", "pills"] },
    ]);
  });

  it("shows the therapist's link exactly what the family sees", async () => {
    const { key } = await paired();
    await put(key, { day: day(0), kinds: ["dressing", "reading"] });
    const doctor = await body(await call("/api/v1/doctor", { auth: await shareOf(key) }));
    expect(doctor.noticed).toEqual([{ day: day(0), kinds: ["dressing", "reading"] }]);
    expect(doctor.noticed).toEqual(await mine(key));
  });

  it("saying the same thing again changes nothing, not even when it was first said", async () => {
    const { key } = await paired();
    await put(key, { day: day(0), kinds: ["plate"] });
    const id = await idOf(key), rows = async () => (await env.DB.prepare("SELECT kind, created_at FROM noticed WHERE patient_id = ? AND day = ? ORDER BY created_at").bind(id, day(0)).all<{ kind: string; created_at: number }>()).results;
    const [first] = await rows();
    await new Promise((ok) => setTimeout(ok, 5));
    await put(key, { day: day(0), kinds: ["plate", "plate"] });
    await put(key, { day: day(0), kinds: ["plate", "pills"] });
    const now = await rows();
    expect(now.map((x) => x.kind)).toEqual(["plate", "pills"]);
    expect(now[0].created_at).toBe(first.created_at);
  });

  it("replaces the day it's given and leaves the others alone; an empty set clears the day", async () => {
    const { key } = await paired();
    await put(key, { day: day(-1), kinds: ["reading"] });
    await put(key, { day: day(0), kinds: ["plate", "pills", "bumped"] });
    await put(key, { day: day(0), kinds: ["pills"] });
    expect(await mine(key)).toEqual([{ day: day(0), kinds: ["pills"] }, { day: day(-1), kinds: ["reading"] }]);
    const cleared = await put(key, { day: day(0), kinds: [] });
    expect(await body(cleared)).toEqual({ day: day(0), kinds: [] });
    expect(await mine(key)).toEqual([{ day: day(-1), kinds: ["reading"] }]);
  });

  it("“nothing today” stands alone", async () => {
    const { key } = await paired();
    await put(key, { day: day(0), kinds: ["none"] });
    const r = await put(key, { day: day(0), kinds: ["none", "plate"] });
    expect(r.status).toBe(400);
    expect((await body(r)).error.code).toBe("bad_kinds");
    expect(await mine(key)).toEqual([{ day: day(0), kinds: ["none"] }]);
    await put(key, { day: day(0), kinds: ["plate"] });
    expect(await mine(key)).toEqual([{ day: day(0), kinds: ["plate"] }]);
  });

  it("the database takes every kind the API does, and no other", async () => {
    const { key } = await paired();
    expect((await put(key, { day: day(0), kinds: NOTICED.filter((k) => k !== "none") })).status).toBe(200);
    expect((await put(key, { day: day(-1), kinds: ["none"] })).status).toBe(200);
    const id = await idOf(key);
    const add = (d: string, kind: string) => env.DB.prepare("INSERT INTO noticed (patient_id, day, kind, created_at) VALUES (?, ?, ?, 1)").bind(id, d, kind).run();
    await expect(add(day(-3), "score")).rejects.toThrow(/CHECK/);
    await expect(add("yesterday", "plate")).rejects.toThrow(/CHECK/);
    await expect(add(day(0), "plate")).rejects.toThrow(/UNIQUE/);
  });

  const bad: [string, () => unknown, string][] = [
    ["an unknown kind", () => ({ day: day(0), kinds: ["plate", "score"] }), "bad_kinds"],
    ["a kind that isn't text", () => ({ day: day(0), kinds: [1] }), "bad_kinds"],
    ["kinds that aren't a list", () => ({ day: day(0), kinds: "plate" }), "bad_kinds"],
    ["no kinds at all", () => ({ day: day(0) }), "bad_kinds"],
    ["a very long list", () => ({ day: day(0), kinds: Array.from({ length: 50 }, () => "plate") }), "bad_kinds"],
    ["no day", () => ({ kinds: ["plate"] }), "bad_day"],
    ["a day in words", () => ({ day: "today", kinds: ["plate"] }), "bad_day"],
    ["a day with a time", () => ({ day: new Date().toISOString(), kinds: ["plate"] }), "bad_day"],
    ["a date that doesn't exist", () => ({ day: `${day(0).slice(0, 4)}-02-30`, kinds: ["plate"] }), "bad_day"],
    ["61 days ago", () => ({ day: day(-61), kinds: ["plate"] }), "bad_day"],
    ["the day after tomorrow", () => ({ day: day(2), kinds: ["plate"] }), "bad_day"],
  ];
  it("refuses anything that isn't a known kind on a recent day, and stores nothing", async () => {
    for (const [what, make, code] of bad) {
      const { key } = await paired();            // a family each: the limit is ten a minute
      const r = await put(key, make());
      expect(r.status, what).toBe(400);
      expect((await body(r)).error.code, what).toBe(code);
      expect(await mine(key), what).toEqual([]);
    }
  });

  it("takes sixty days back, and a day ahead for families east of London", async () => {
    const { key } = await paired();
    expect((await put(key, { day: day(-60), kinds: ["plate"] })).status).toBe(200);
    expect((await put(key, { day: day(1), kinds: ["plate"] })).status).toBe(200);
    expect(await mine(key)).toHaveLength(2);
  });
});

describe("Who can touch what a family noticed", () => {
  it("needs the family's own key: not nothing, not a wrong one, not a therapist's link", async () => {
    const { key } = await paired();
    const b = { day: day(0), kinds: ["plate"] };
    expect((await put(undefined, b)).status).toBe(401);
    expect((await put("x".repeat(43), b)).status).toBe(401);
    expect((await put(await shareOf(key), b)).status).toBe(401);
    expect((await call("/api/v1/doctor/noticed", { method: "PUT", auth: await shareOf(key), body: b })).status).toBe(404);
    expect(await mine(key)).toEqual([]);
  });

  it("one family's day never reaches another's", async () => {
    const a = await paired("Papa"), b = await paired("Nani");
    await put(a.key, { day: day(0), kinds: ["plate"] });
    await put(b.key, { day: day(0), kinds: ["pills"] });
    await put(b.key, { day: day(0), kinds: [] });
    expect(await mine(a.key)).toEqual([{ day: day(0), kinds: ["plate"] }]);
    expect(await mine(b.key)).toEqual([]);
    expect((await body(await call("/api/v1/doctor", { auth: await shareOf(b.key) }))).noticed).toEqual([]);
  });

  it("goes with Delete everything", async () => {
    const { key } = await paired("Papa");
    await put(key, { day: day(0), kinds: ["plate"] });
    const id = await idOf(key);
    const count = () => env.DB.prepare("SELECT COUNT(*) AS n FROM noticed WHERE patient_id = ?").bind(id).first<{ n: number }>();
    expect((await count())!.n).toBe(1);
    expect((await call("/api/v1/me", { method: "DELETE", auth: key, body: { confirm: "Papa" } })).status).toBe(204);
    expect((await count())!.n).toBe(0);
  });
});

describe("How much comes back", () => {
  it("the last ninety days, for the family and the therapist", async () => {
    const { key } = await paired();
    const id = await idOf(key);
    const add = (from: number) => env.DB.prepare("INSERT INTO noticed (patient_id, day, kind, created_at) VALUES (?, ?, 'plate', 1)").bind(id, day(from)).run();
    await add(-91);
    await add(-90);
    expect(await mine(key)).toEqual([{ day: day(-90), kinds: ["plate"] }]);
    expect((await body(await call("/api/v1/doctor", { auth: await shareOf(key) }))).noticed).toEqual([{ day: day(-90), kinds: ["plate"] }]);
  });

  it("twenty changes a minute for a family, then a pause, and other families don't notice", async () => {
    await sameMinute();
    const a = await paired(), b = await paired();
    for (let i = 0; i < 20; i++) expect((await put(a.key, { day: day(0), kinds: i % 2 ? ["plate"] : ["pills"] })).status).toBe(200);
    const r = await put(a.key, { day: day(0), kinds: [] });
    expect(r.status).toBe(429);
    expect(r.headers.get("retry-after")).toBe("60");
    expect((await body(r)).error.code).toBe("slow_down");
    expect(await mine(a.key)).toEqual([{ day: day(0), kinds: ["plate"] }]);
    expect((await put(b.key, { day: day(0), kinds: ["plate"] })).status).toBe(200);
  });
});

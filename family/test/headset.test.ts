// A report about a headset, sent from /xr?test: kept as what it says about the headset, and nothing about who sent it.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { cleanup, HEADSET_KEEP_DAYS } from "../src/cleanup";
import { call } from "./helpers";

const DAY = 24 * 3600 * 1000;
const report = (more: Record<string, unknown> = {}) => ({
  schema: "purna.headset.v1", at: "2026-12-24T10:00:00.000Z", browser: "OculusBrowser/41.0 Chrome/142", model: "Quest 3", gpu: "Adreno (TM) 740", mode: "immersive-ar", can: { ar: true, vr: true }, blend: "alpha-blend", features: ["hit-test", "hand-tracking"], second: "",
  view: { wide: 80.1234567, tall: 96, sharp: 20.4, eyes: 2, width: 1680, height: 1760 }, inputs: [{ way: "tracked-pointer", hand: "right", profiles: ["generic-hand"], joints: true }], surface: 1.4, sound: "running",
  pace: { rate: 72, frames: 4000, middle: 14, slow: 14, longest: 31, late: 0.004, eased: 0 }, lost: { times: 0, seconds: 0 }, read: true, stand: true, held: false, well: "fine",
  reached: [{ at: "left", seconds: 6, misses: 1, head: 25, by: "a hand" }, { at: "middle", seconds: 2, misses: 0, head: 1, by: "a hand" }, { at: "right", seconds: 3, misses: 0, head: -24, by: "a hand" }], heard: [{ rang: "L", said: "L" }, { rang: "R", said: "R" }], ...more,
});
const kept = async (model: string) => (await env.DB.prepare("SELECT * FROM headsets WHERE model = ?").bind(model).all<{ id: string; created_at: number; model: string; ready: number; json: string }>()).results;

describe("POST /headsets", () => {
  it("keeps the report, and nothing about who sent it", async () => {
    const r = await call("/api/v1/headsets", { body: report({ model: "Test A", name: "Harsh", email: "someone@example.com", at: "1999-01-01T00:00:00.000Z", eyes: 63.4 }), headers: { "cf-connecting-ip": "203.0.113.9", "user-agent": "Something" } });
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true });
    const [row] = await kept("Test A"), saved = JSON.parse(row.json);
    expect(row.ready).toBe(1);
    expect(saved).toMatchObject({ schema: "purna.headset.v1", mode: "immersive-ar", view: { wide: 80.123, eyes: 2 }, heard: [{ rang: "L", said: "L" }, { rang: "R", said: "R" }] });
    expect(row.json).not.toMatch(/Harsh|someone@|203\.0\.113|1999|Something/);          // only the fields it knows, and our own clock
    expect([saved.eyes, row.json.includes("63.4")]).toEqual([undefined, false]);         // how far their eyes are apart, which older pages still send
    expect((await env.DB.prepare("SELECT name FROM pragma_table_info('headsets')").all<{ name: string }>()).results.map((c) => c.name).sort()).toEqual(["created_at", "id", "json", "model", "ready"]);
  });
  it("keeps one that stopped half way, as not ready", async () => {
    expect((await call("/api/v1/headsets", { body: report({ model: "Test B", read: null, stand: null, well: null, surface: null, reached: [], heard: [{ rang: "R", said: null }], pace: { ...report().pace, rate: null } }) })).status).toBe(201);
    expect((await kept("Test B"))[0].ready).toBe(0);
  });
  it("turns away what isn't a report, or is too much of one", async () => {
    for (const more of [{ schema: "purna.session.v1" }, { mode: "inline" }, { browser: "x".repeat(401) }, { features: new Array(41).fill("a") }, { reached: new Array(4).fill(report().reached[0]) }, { well: "great" }, { view: null }, { inputs: [null] }, { surface: -1 }, { pace: { ...report().pace, late: 2 } }]) {
      const r = await call("/api/v1/headsets", { body: report({ model: "Test C", ...more }) });
      expect(r.status, JSON.stringify(more).slice(0, 60)).toBe(400);
      expect(((await r.json()) as { error: { code: string } }).error.code).toBe("bad_report");
    }
    expect(await kept("Test C")).toHaveLength(0);
  });
  it("takes ten a minute from one place", async () => {
    const from = { "cf-connecting-ip": "198.51.100.251" };
    for (let i = 0; i < 10; i++) expect((await call("/api/v1/headsets", { body: report({ model: "Test D" }), headers: from })).status).toBe(201);
    expect((await call("/api/v1/headsets", { body: report({ model: "Test D" }), headers: from })).status).toBe(429);
  });
  it("goes after two years", async () => {
    await call("/api/v1/headsets", { body: report({ model: "Test E" }) });
    await cleanup(env, Date.now() + (HEADSET_KEEP_DAYS - 1) * DAY);
    expect(await kept("Test E")).toHaveLength(1);
    expect((await cleanup(env, Date.now() + (HEADSET_KEEP_DAYS + 1) * DAY)).headsets).toBeGreaterThan(0);
    expect(await kept("Test E")).toHaveLength(0);
  });
});

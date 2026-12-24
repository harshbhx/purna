// "Tell me when it's ready": one email address per device, kept only until that one message is sent.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { cleanup, NOTIFY_KEEP_DAYS } from "../src/cleanup";
import { call, sameMinute } from "./helpers";

let n = 0;
const mail = () => `person${++n}.${Math.random().toString(36).slice(2, 8)}@example.com`;
/** A new one every time. Picked by chance, two were alike now and then, shared a limit, and a test failed that had nothing wrong with it. */
let given = 0;
const ip = () => `198.18.${given >> 8}.${given++ & 255}`;
const rows = async (email: string) => (await env.DB.prepare("SELECT email, device, lang, created_at FROM notify WHERE email = ? ORDER BY device").bind(email).all<{ email: string; device: string; lang: string; created_at: number }>()).results;

describe("POST /notify", () => {
  it("keeps the address, the device and the language, and nothing else", async () => {
    const email = mail();
    const r = await call("/api/v1/notify", { body: { email, device: "quest", lang: "fr" }, headers: { "cf-connecting-ip": "203.0.113.77", "user-agent": "Test" } });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
    expect(r.headers.get("access-control-allow-origin")).toBeNull();
    const [row] = await rows(email);
    expect(row).toMatchObject({ email, device: "quest", lang: "fr" });
    const columns = (await env.DB.prepare("SELECT name FROM pragma_table_info('notify')").all<{ name: string }>()).results.map((c) => c.name);
    expect(columns.sort()).toEqual(["created_at", "device", "email", "lang"]);
  });

  it("gives the same answer the second time, so nobody can test who is on the list, and keeps one row per device", async () => {
    const email = mail();
    const first = await call("/api/v1/notify", { body: { email, device: "specs" } });
    const again = await call("/api/v1/notify", { body: { email: ` ${email.replace("example", "EXAMPLE")} `, device: "specs", lang: "xx" } });
    expect(again.status).toBe(first.status);
    expect(await again.json()).toEqual(await first.json());
    expect(await rows(email)).toHaveLength(1);
    await call("/api/v1/notify", { body: { email, device: "galaxy" } });
    expect((await rows(email)).map((r) => r.device)).toEqual(["galaxy", "specs"]);
    expect((await rows(email)).every((r) => r.lang === "en")).toBe(true);
  });

  it("refuses an address that can't be one, and a device we don't list", async () => {
    for (const email of ["", "nope", "a@b", "a b@example.com", "a@example.com\nbcc: x@example.com", `${"a".repeat(250)}@example.com`, "a@@example.com", "a@exa\u200bmple.com", 7, null]) {
      const r = await call("/api/v1/notify", { body: { email, device: "quest" } });
      expect(r.status, String(email)).toBe(400);
      expect(((await r.json()) as { error: { code: string } }).error.code, String(email)).toBe("bad_email");
    }
    const r = await call("/api/v1/notify", { body: { email: mail(), device: "toaster" } });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe("bad_device");
  });

  it("slows one caller down after 10 a minute", async () => {
    await sameMinute();
    const a = ip();
    for (let i = 0; i < 10; i++) expect((await call("/api/v1/notify", { body: { email: mail(), device: "quest" }, headers: { "cf-connecting-ip": a } })).status).toBe(200);
    expect((await call("/api/v1/notify", { body: { email: mail(), device: "quest" }, headers: { "cf-connecting-ip": a } })).status).toBe(429);
  });
});

describe("DELETE /notify", () => {
  it("takes one address off one device's list, and says the same whether or not it was there", async () => {
    const email = mail();
    await call("/api/v1/notify", { body: { email, device: "quest" } });
    await call("/api/v1/notify", { body: { email, device: "metaglasses" } });
    const r = await call("/api/v1/notify", { method: "DELETE", body: { email, device: "quest" } });
    expect(r.status).toBe(204);
    expect((await rows(email)).map((x) => x.device)).toEqual(["metaglasses"]);
    expect((await call("/api/v1/notify", { method: "DELETE", body: { email: mail(), device: "quest" } })).status).toBe(204);
  });
});

it("nobody stays on the list for more than two years", async () => {
  const email = mail();
  await call("/api/v1/notify", { body: { email, device: "quest" } });
  expect(NOTIFY_KEEP_DAYS).toBe(730);
  const day = 24 * 3600 * 1000;
  await cleanup(env, Date.now() + 729 * day);
  expect(await rows(email)).toHaveLength(1);
  const r = await cleanup(env, Date.now() + 731 * day);
  expect(r.notify).toBeGreaterThanOrEqual(1);
  expect(await rows(email)).toHaveLength(0);
});

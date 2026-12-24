// What the server says about something it hasn't got. In a real browser, and with an update going on: e2e/update.spec.ts.
import { describe, expect, it } from "vitest";
import type { Env } from "../src/api";
import worker from "../src/worker";
import wrangler from "../wrangler.toml?raw";

const YEAR = "public, max-age=31536000, immutable";
/** What Cloudflare hands over: the page for a wrong address, one script, and for everything else nothing, with the rule of
 *  public/_headers for that address on it. */
const files = { fetch: async (r: Request) => {
  const at = new URL(r.url).pathname;
  if (at === "/404") return new Response("<!doctype html>Nothing grows here", { headers: { "content-type": "text/html", "content-security-policy": "script-src 'self'" } });
  return new Response(at === "/assets/here.js" ? "1" : null, { status: at === "/assets/here.js" ? 200 : 404, headers: { "cache-control": YEAR } });
} };
const open = (path: string) => worker.fetch(new Request(`https://purna.tech${path}`), { ASSETS: files } as unknown as Env);

describe("something that isn't there", () => {
  it("a script is asked for again the next time: no browser keeps the answer", async () => {
    const r = await open("/assets/play-BMzEnTel.js");
    expect([r.status, r.headers.get("cache-control"), r.headers.get("content-type")]).toEqual([404, "no-store", "text/plain"]);
  });
  it("one that's there is kept, as public/_headers says", async () => {
    const r = await open("/assets/here.js");
    expect([r.status, r.headers.get("cache-control")]).toEqual([200, YEAR]);
  });
  it("a wrong address gets the page that says so, with a page's own rules, and a real 404", async () => {
    const r = await open("/nowhere");
    expect([r.status, r.headers.get("content-type"), r.headers.get("content-security-policy"), r.headers.get("cache-control")]).toEqual([404, "text/html", "script-src 'self'", null]);
    expect(await r.text()).toContain("Nothing grows here");
  });
  it("is left to us: Cloudflare's own answer would come before this code", () => {
    expect(wrangler).toMatch(/^not_found_handling = "none"$/m);
  });
});

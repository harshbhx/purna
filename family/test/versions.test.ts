// The saved versions of the site are old code at the address where a browser keeps a family's only key. Each runs in a box of its
// own (src/worker.ts), and today's pages don't. In a real browser: e2e/saved-version.spec.ts.
import { describe, expect, it } from "vitest";
import type { Env } from "../src/api";
import worker from "../src/worker";
import wrangler from "../wrangler.toml?raw";

const HERE = "https://purna.tech";
/** Every folder in versions/ that has a site in it. */
const saved = Object.keys((import.meta as unknown as { glob(p: string): Record<string, unknown> }).glob("../versions/*/index.html")).map((f) => f.split("/")[2]!);
/** What Cloudflare hands over for a file, with the rules of public/_headers on it. */
const files = { fetch: async () => new Response("<!doctype html>", { headers: { "content-security-policy": "script-src 'self'", "cross-origin-opener-policy": "same-origin", "x-robots-tag": "noindex" } }) };
const open = (path: string) => worker.fetch(new Request(HERE + path), { ASSETS: files } as unknown as Env);
const rules = (r: Response) => r.headers.get("content-security-policy") ?? "";

describe("a saved version of the site", () => {
  it("can't read what this browser keeps, or ask our server for anything", async () => {
    expect(saved).toContain("hackathon");
    for (const [path, name] of saved.flatMap((n) => ["/", "/join", "/doctor", "/assets/x.js"].map((p) => [`/${n}${p}`, n] as const))) {
      const r = await open(path), box = /(?:^|, )sandbox ([^;,]*)/.exec(rules(r))?.[1];
      expect(box, path).toContain("allow-scripts");
      expect(box, path).not.toContain("allow-same-origin");
      expect(rules(r), path).toMatch(/^script-src 'self', /);                          // the rules for every page still hold
      expect(rules(r), path).toContain(`connect-src ${HERE}/${name}/`);
      expect(r.headers.get("access-control-allow-origin"), path).toBe("*");            // or its own scripts wouldn't load
      expect(r.headers.get("cross-origin-opener-policy"), path).toBeNull();            // or a browser may refuse the page
      expect(r.headers.get("x-robots-tag"), path).toBe("noindex");
    }
  });
  it("is asked for here first, or its files would go out as they are", () => {
    const first = JSON.parse(/run_worker_first = (\[.*\])/.exec(wrangler)![1]!) as string[];
    expect(first).toEqual(["/api/*", ...saved.map((n) => `/${n}/*`)]);
  });
  it("leaves today's pages as they are", async () => {
    for (const path of ["/", "/join", "/family", "/hackathons", "/docs/privacy"]) {
      const r = await open(path);
      expect(rules(r), path).toBe("script-src 'self'");
      expect(r.headers.get("cross-origin-opener-policy"), path).toBe("same-origin");
      expect(r.headers.get("access-control-allow-origin"), path).toBeNull();
    }
  });
});

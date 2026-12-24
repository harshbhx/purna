// @vitest-environment node
// The files of the builds before stay within reach (scripts/older.ts). A small server is the live site here, and each build a folder.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { keepOlder, older, WEEK, type Files } from "../scripts/older";

let root: string, live: string, server: Server, at: string, asked: string[], instead: (path: string, res: ServerResponse) => boolean;
beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "purna-older-")); live = ""; asked = []; instead = () => false;
  // Like Cloudflare: the newest build and nothing else, and a page of its own for what isn't there.
  server = createServer((req, res) => {
    asked.push(req.url!);
    if (instead(req.url!, res)) return;
    const file = join(live, req.url!), there = !!live && existsSync(file);
    res.writeHead(there ? 200 : 404, { "content-type": there ? "text/javascript" : "text/html" }).end(there ? readFileSync(file) : "<h1>Nothing grows here.</h1>");
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(async () => { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); rmSync(root, { recursive: true }); vi.restoreAllMocks(); });

/** A build: its files by name, each saying which build it's from. */
function build(name: string, files: string[]): string {
  const out = join(root, name);
  mkdirSync(join(out, "assets"), { recursive: true });
  for (const f of files) writeFileSync(join(out, "assets", f), `made for ${f}`);
  return out;
}
const has = (out: string) => readdirSync(join(out, "assets")).sort(), list = (out: string) => JSON.parse(readFileSync(join(out, "files.json"), "utf8")) as Files;
/** What Cloudflare does with every push: the build, then what's older, then it's live. */
async function renew(name: string, files: string[], now: number, most?: number) { const out = build(name, files), said = await keepOlder(out, at, { now, ...(most ? { most } : {}) }); live = out; return { out, ...said }; }

it("keeps what the page before asks for, byte for byte, for a week from the day it was replaced", async () => {
  const DAY = 86_400;
  await renew("one", ["play-a.js", "react-1.js"], 0);
  // Nothing new for three weeks, and then an update: the page was opened a minute ago, whatever the age of its files.
  const two = await renew("two", ["play-b.js", "react-1.js"], 21 * DAY);
  expect([has(two.out), two.kept, two.lost]).toEqual([["play-a.js", "play-b.js", "react-1.js"], 1, 0]);
  expect(readFileSync(join(two.out, "assets/play-a.js"), "utf8")).toBe("made for play-a.js");
  // Three more in the week after: all of them still have the first one, and the clock doesn't start again.
  await renew("three", ["play-c.js", "react-1.js"], 23 * DAY);
  expect(has((await renew("four", ["play-d.js", "react-1.js"], 27 * DAY)).out)).toEqual(["play-a.js", "play-b.js", "play-c.js", "play-d.js", "react-1.js"]);
  expect(has((await renew("five", ["play-e.js", "react-1.js"], 21 * DAY + WEEK)).out)).toEqual(["play-b.js", "play-c.js", "play-d.js", "play-e.js", "react-1.js"]);
});

it("starts the clock again for a file that came back and went again", async () => {
  await renew("one", ["play-a.js"], 100);
  await renew("two", ["play-b.js"], 200);
  expect(list((await renew("back", ["play-a.js"], 300)).out)).toMatchObject({ "play-a.js": [expect.any(String), 0], "play-b.js": [expect.any(String), 300] });
  expect(list((await renew("again", ["play-c.js"], 400)).out)["play-a.js"][1]).toBe(400);
});

it("lets the oldest go first when there are too many", async () => {
  await renew("one", ["a.js"], 1);
  await renew("two", ["b.js"], 2, 2);
  await renew("three", ["c.js"], 3, 2);
  expect(has((await renew("four", ["d.js"], 4, 2)).out)).toEqual(["b.js", "c.js", "d.js"]);
});

it("never takes a page that says “not here”, or anything else that isn't the file, for one", async () => {
  await renew("one", ["a.js", "b.js", "c.js"], 1);
  instead = (path, res) => { if (path === "/assets/a.js") { res.writeHead(200).end("<h1>Nothing grows here.</h1>"); return true; } if (path === "/assets/b.js") { res.writeHead(500).end(); return true; } return false; };
  const two = await renew("two", ["d.js"], 2);
  expect([has(two.out), two.kept, two.lost, Object.keys(list(two.out)).sort()]).toEqual([["c.js", "d.js"], 1, 2, ["c.js", "d.js"]]);
  // And a list that isn't one, or that names files outside the folder.
  live = build("odd", []);
  writeFileSync(join(live, "files.json"), JSON.stringify({ "../../theme.js": ["x", 0], ".env": ["x", 0], "sub/x.js": ["x", 0] }));
  asked = [];
  expect((await keepOlder(build("three", ["e.js"]), at)).kept).toBe(0);
  expect(asked).toEqual(["/files.json"]);
  writeFileSync(join(live, "files.json"), "<!doctype html>");
  expect(await keepOlder(build("four", ["e.js"]), at)).toEqual({ kept: 0, lost: 0 });
});

it("lets no build fail or wait: no network, no list yet, a server that never answers", async () => {
  const first = build("first", ["a.js"]);
  expect(await keepOlder(first, "http://127.0.0.1:9")).toEqual({ kept: 0, lost: 0 });
  expect(await keepOlder(first, at)).toEqual({ kept: 0, lost: 0 });
  expect(Object.keys(list(first))).toEqual(["a.js"]);
  live = first;
  instead = (path) => path.startsWith("/assets/");              // says nothing at all
  const since = Date.now(), out = build("second", ["b.js"]);
  expect(await keepOlder(out, at, { wait: 300 })).toEqual({ kept: 0, lost: 1 });
  expect(Date.now() - since).toBeLessThan(3000);
  expect(has(out)).toEqual(["b.js"]);
});

it("asks the live site only on Cloudflare, and says what it has everywhere", async () => {
  const out = build("here", ["a.js"]), went = vi.spyOn(globalThis, "fetch");
  writeFileSync(join(out, "index.html"), "");
  const run = async (p: ReturnType<typeof older>) => { (p.configResolved as (c: unknown) => void)({ build: { outDir: out } }); await (p.closeBundle as { handler: () => Promise<void> }).handler(); };
  vi.stubEnv("WORKERS_CI", "");
  await run(older());
  expect([went.mock.calls, Object.keys(list(out))]).toEqual([[], ["a.js"]]);
  vi.stubEnv("WORKERS_CI", "1");
  went.mockRejectedValue(new TypeError("fetch failed"));
  await run(older());
  expect(went.mock.calls.map(([url]) => url)).toEqual(["https://purna.byharsh.cv/files.json"]);
  vi.unstubAllEnvs();
});

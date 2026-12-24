// The site is renewed while somebody has Purna open, or is just opening it, and nobody is left with an empty page.
//
// A small server stands in for Cloudflare's: it answers with the build that's live and with nothing older, and says of a file it
// doesn't have "not here, and that's so for a year", as the live site does (public/_headers). The next build has the same pages
// and parts, each part under another name, and brings along what's older the way a real one does (scripts/older.ts).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, request as ask, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test, type Page } from "./test";
import { keepOlder } from "../scripts/older";
import { finishRound, keepIt, keepSettings } from "./helpers";

const DIST = resolve("dist"), YEAR = "public, max-age=31536000, immutable";
const KIND: Record<string, string> = { js: "text/javascript", css: "text/css", html: "text/html; charset=utf-8", json: "application/json" };

let server: Server, here = "", next = "", live: "this" | "next" = "this";
/** The names of the scripts this server doesn't have, whichever build they're from. */
let lacks: (name: string) => boolean = () => false, missed = 0;
/** While this isn't done, no script leaves the server: a line that's only slow. */
let held: Promise<void> = Promise.resolve();

test.beforeEach(async ({ baseURL }) => {
  const { hostname, port } = new URL(baseURL!);
  live = "this"; lacks = () => false; missed = 0; held = Promise.resolve();
  next = mkdtempSync(join(tmpdir(), "purna-next-"));
  server = createServer(async (req, res) => {
    if (/^\/assets\/.*\.js/.test(req.url!)) await held;
    const path = new URL(req.url!, "http://x").pathname, part = /^\/assets\/([\w.-]+)$/.exec(path)?.[1], page = path === "/" ? "/index.html" : `${path}.html`;
    const own = live === "next" ? [path, page].map((p) => join(next, p)).find((p) => /\.\w+$/.test(p) && existsSync(p)) : undefined;
    if (part && (lacks(part) || (live === "next" && !own))) { missed++; res.writeHead(404, { "content-type": KIND.html, "cache-control": YEAR }).end("<h1>Nothing grows here.</h1>"); return; }
    if (own) { res.writeHead(200, { "content-type": KIND[own.split(".").pop()!] ?? "application/octet-stream", "cache-control": part ? YEAR : "public, max-age=0, must-revalidate" }).end(readFileSync(own)); return; }
    const on = ask({ hostname, port, path: req.url, method: req.method, headers: { ...req.headers, host: `${hostname}:${port}` } }, (r) => { res.writeHead(r.statusCode!, r.headers); r.pipe(res); });
    on.on("error", () => req.socket.destroy());
    req.pipe(on);
  });
  await new Promise<void>((ok) => server.listen(0, "localhost", ok));
  here = `http://localhost:${(server.address() as AddressInfo).port}`;
});
test.afterEach(async () => { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); rmSync(next, { recursive: true, force: true }); });

/** Makes the next build and puts it live. */
async function renew() {
  mkdirSync(join(next, "assets"));
  const names = new Map(readdirSync(join(DIST, "assets")).map((f) => [f, f.replace(/-([\w-]{8})\.(js|css)$/, (_, hash: string, kind: string) => `-${[...hash].reverse().join("")}.${kind}`)]));
  const every = new RegExp([...names.keys()].filter((f) => names.get(f) !== f).map((f) => f.replace(/[.]/g, "\\.")).join("|"), "g"), renamed = (file: string) => readFileSync(file, "utf8").replace(every, (f) => names.get(f)!);
  for (const [was, is] of names) writeFileSync(join(next, "assets", is), was === is ? readFileSync(join(DIST, "assets", was)) : renamed(join(DIST, "assets", was)));
  for (const f of readdirSync(DIST, { recursive: true, encoding: "utf8" })) if (/^((docs|guides)\/)?[\w-]+\.html$/.test(f)) { mkdirSync(join(next, f, ".."), { recursive: true }); writeFileSync(join(next, f), renamed(join(DIST, f))); }
  const { kept, lost } = await keepOlder(next, here);
  expect([kept > 50, lost]).toEqual([true, 0]);
  live = "next";
}
const scripts = (page: Page) => page.evaluate(() => [...document.scripts].map((s) => s.src).filter((s) => s.includes("/assets/")).join());

test("a round that was open when the site was renewed goes on to its end, and can be saved", async ({ page }) => {
  test.setTimeout(60_000);
  await keepSettings(page, {});
  await page.goto(`${here}/play`);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("[data-stage=task]")).toBeVisible();
  const before = await scripts(page);
  await renew();
  // The code that keeps a page on this device is fetched now, by its old name.
  await finishRound(page);
  await keepIt(page);
  await page.getByRole("switch", { name: "Only on this device" }).click();
  await page.getByLabel("Who played?").fill("Nana");
  await page.locator("#save-go").click();
  await expect(page.locator("#save")).toContainText("It’s on Nana’s page.");
  expect(missed).toBe(0);
  // The next page is a new one, with everything it needs.
  await page.getByRole("link", { name: "Open the page" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nana’s practice" })).toBeVisible();
  expect(await scripts(page)).not.toBe(before);
});

for (const [path, h1] of [["/play", "Find the whole lamps."], ["/doctor#demo", /./], ["/family#example", /./]] as const) {
  test(`${path}, opened from a server that has the new page and not its scripts yet, opens by itself`, async ({ page }) => {
    await renew();
    // The update is on its way round: for two seconds, some of the new scripts aren't here.
    lacks = (name) => /^(site|vendor|session)-/.test(name) && !existsSync(join(DIST, "assets", name));
    await page.goto(here + path);
    await expect.poll(() => missed).toBeGreaterThan(0);
    await page.waitForTimeout(2000);
    lacks = () => false;
    await expect(page.locator("#root h1, #root #tab-h").first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#root")).toContainText(h1);
    expect(new URL(page.url()).hash).toBe(new URL(here + path).hash);
  });
}

test("a round's first screen is there before its scripts, and Start pressed on it isn't lost", async ({ page }) => {
  let come = () => {};
  held = new Promise((ok) => { come = ok; });
  await page.goto(`${here}/play`, { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
  await page.locator("#play-start").click();
  await expect(page.locator("#play-start")).toHaveText("Opening…");
  await expect(page.locator("[data-stage=practice]")).toHaveCount(0);
  come();
  await expect(page.locator("[data-stage=practice]")).toBeVisible();
  await expect(page.locator("#play-table")).toBeFocused();
});

test("whoever has chosen something else isn't shown the lamps first", async ({ page }) => {
  let come = () => {};
  held = new Promise((ok) => { come = ok; });
  await keepSettings(page, { theme: "cups" });
  await page.goto(`${here}/play`, { waitUntil: "commit" });
  await page.waitForTimeout(1200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(0);
  come();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find the whole cups.");
});

test("scripts that never come: the words can be read, the links work, and Try again does what it says", async ({ page }) => {
  test.setTimeout(60_000);
  let opened = 0;
  page.on("framenavigated", (f) => { if (f === page.mainFrame()) opened++; });
  lacks = (name) => name.endsWith(".js");
  // A page with words of its own keeps them.
  await page.goto(`${here}/guides/eating-half-the-plate`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // One without any says so, in the language of whoever reads it, and doesn't open itself again and again.
  await page.goto(`${here}/play?lang=es`);
  await expect(page.getByRole("heading", { level: 1, name: "Algo ha fallado aquí." })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("link", { name: "Ir a la página de inicio" })).toHaveAttribute("href", "/");
  await page.goto(`${here}/play?lang=en`);
  await expect(page.getByRole("heading", { level: 1, name: "Something went wrong here." })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(3000);
  expect(opened).toBe(3);
  lacks = () => false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeVisible();
});

// The page's own scripts didn't come (web/public/theme.js): it asks for everything again, opens by itself once it's all there, and
// until then a page without words of its own says what's going on. e2e/update.spec.ts does the same in a real browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { drawLate } from "@/prerender";
import { LANGS } from "@/lib/lang";

const script = readFileSync(join(__dirname, "..", "web", "public", "theme.js"), "utf8"), AT = "https://purna.byharsh.cv";
const PAGE = `<script src="/theme.js"></script><link rel="modulepreload" href="/assets/site-new.js"><script type="module" src="/assets/play-new.js"></script><link rel="stylesheet" href="/assets/styles-new.css">`;
/** What this device was told of each file before, and what the server says now. */
let kept: Record<string, boolean>, there: Record<string, boolean>, line: boolean, asked: string[], opened: number, stop: AbortController;

beforeEach(() => {
  vi.useFakeTimers();
  kept = {}; there = { "/assets/site-new.js": true, "/assets/play-new.js": true, "/assets/styles-new.css": true }; line = true; asked = []; opened = 0; stop = new AbortController();
  history.replaceState(null, "", "/play");
  localStorage.clear();
  document.body.innerHTML = `<div id="root"></div>${drawLate()}`;
  // Every run of the script listens on the same window here, so each test takes its own away again.
  const listen = window.addEventListener.bind(window);
  vi.spyOn(window, "addEventListener").mockImplementation((k: string, f: unknown, o?: unknown) => listen(k, f as EventListener, { ...(typeof o === "object" ? o : { capture: !!o }), signal: stop.signal }));
  vi.stubGlobal("fetch", async (url: string, o: RequestInit = {}) => {
    const path = new URL(url, AT).pathname;
    if (!line) throw new TypeError("Failed to fetch");
    if (!path.startsWith("/assets/")) { asked.push(`${path} ${o.cache}`); return new Response(PAGE); }
    if (o.cache === "reload" || !(path in kept)) { asked.push(path); kept[path] = there[path] ?? false; }     // a "not there" is kept like anything else
    return new Response("", { status: kept[path] ? 200 : 404 });
  });
});
afterEach(() => { stop.abort(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = ""; });

const run = () => new Function("location", script)({ href: `${AT}/play`, origin: AT, protocol: "https:", hostname: "purna.byharsh.cv", pathname: "/play", search: location.search, replace: vi.fn(), reload: () => { opened++; } });
/** One of the page's files fails, as the browser says so. */
function fails(tag: "script" | "link", path: string, rel = "") {
  const el = document.createElement(tag);
  if (el instanceof HTMLLinkElement) { el.rel = rel; el.setAttribute("href", AT + path); } else el.setAttribute("src", AT + path);
  document.head.append(el);
  el.dispatchEvent(new Event("error"));
  el.remove();
}
const h1 = () => document.querySelector("h1")?.textContent ?? null, wait = (ms: number) => vi.advanceTimersByTimeAsync(ms);

it("asks past what the device remembers, and opens the page once everything is there", async () => {
  kept = { "/assets/site-new.js": false, "/assets/play-new.js": true };
  there["/assets/site-new.js"] = false;                         // this server hasn't had the update yet
  run();
  fails("script", "/assets/play-new.js");
  await wait(1000);
  expect([opened, h1()]).toEqual([0, null]);
  there["/assets/site-new.js"] = true;
  await wait(1500);
  expect(opened).toBe(1);
  expect(asked.filter((p) => p === "/assets/play-new.js")).toEqual([]);          // what's here already isn't fetched again
  expect(asked).toContain("/play no-cache");
});

it("opens it three times at most by itself, and as often as somebody asks", async () => {
  for (let i = 0; i < 5; i++) { run(); fails("script", "/assets/play-new.js"); await wait(100); }
  expect(opened).toBe(3);
  history.replaceState({ purna: 2, ...(history.state as object) }, "");
  await wait(70_000);
  expect([opened, h1()]).toEqual([3, "Something went wrong here."]);
  document.querySelector<HTMLButtonElement>("[data-again]")!.click();
  await wait(10);
  expect(opened).toBe(4);
  // Five minutes on it may again, and what else the page noted there is still there.
  await wait(300_000);
  run(); fails("script", "/assets/play-new.js"); await wait(100);
  expect([opened, (history.state as { purna: number }).purna]).toEqual([5, 2]);
});

it("says so in the language this device reads, with a button and a way home, while there's nothing to be had", async () => {
  for (const { code } of LANGS) {
    localStorage.setItem("purna.lang", code);
    document.body.innerHTML = `<div id="root"></div>${drawLate()}`;
    line = false;
    run(); fails("script", "/assets/play-new.js");
    await wait(4000);
    const said = document.querySelectorAll("body > main [lang]");
    expect([...said].map((d) => d.getAttribute("lang")), code).toEqual([code]);
    expect(said[0].querySelector("a")!.getAttribute("href")).toBe("/");
    stop.abort(); stop = new AbortController();
  }
  // The line comes back: nobody has to press anything.
  run(); fails("script", "/assets/play-new.js");
  await wait(4000);
  line = true;
  window.dispatchEvent(new Event("online"));
  await wait(10);
  expect(opened).toBe(1);
});

it("leaves a page alone that has words of its own, and one whose scripts have come", async () => {
  line = false;
  document.getElementById("root")!.innerHTML = "<h1>Half the plate</h1>";
  run(); fails("script", "/assets/play-new.js");
  await wait(20_000);
  expect(document.querySelectorAll("h1")).toHaveLength(1);
});

it("only says it's opening while the line is slow, and goes when the page is there", async () => {
  run();
  await wait(7000);
  expect(h1()).toBeNull();
  await wait(1500);
  expect([h1(), document.querySelector("[data-again]"), document.querySelector("body > main a[href='/']:not([aria-label])")?.textContent]).toEqual(["Opening…", null, "Go to the home page"]);
  const entry = document.createElement("script");
  document.head.append(entry);
  entry.dispatchEvent(new Event("load"));
  expect([h1(), opened]).toEqual([null, 0]);
});

/** A round's first screen, drawn ahead: only a picture of it. */
const picture = () => { document.body.innerHTML = `<div id="root"><div data-early><h1>Find the whole lamps.</h1><button id="play-start">Start</button></div></div>${drawLate()}`; };

it("presses Start once more when it was pressed on the picture of the page", async () => {
  picture();
  run();
  const start = document.getElementById("play-start") as HTMLButtonElement;
  start.click(); start.click();
  expect([start.textContent, start.disabled]).toEqual(["Opening…", true]);
  let begun = 0;
  document.getElementById("root")!.innerHTML = '<button id="play-start">Start</button>';
  document.getElementById("play-start")!.addEventListener("click", () => { begun++; });
  await wait(0);
  document.getElementById("root")!.append("more of it");
  await wait(0);
  expect(begun).toBe(1);
});

it("doesn't show somebody else's first screen to whoever has choices, a page or a check of their own", () => {
  const waits = (address = "/play") => { document.documentElement.removeAttribute("data-wait"); history.replaceState(null, "", address); run(); return document.documentElement.hasAttribute("data-wait"); };
  picture();
  localStorage.setItem("purna.theme", "dark");
  expect([waits(), waits("/play?lang=en")]).toEqual([false, false]);
  expect(waits("/play?check")).toBe(true);
  for (const k of ["purna.settings", "purna.familyKey", "purna.own", "purna.unsent"]) { localStorage.setItem(k, "x"); expect(waits(), k).toBe(true); localStorage.removeItem(k); }
  sessionStorage.setItem("purna.played", "[]");
  expect(waits()).toBe(true);
  sessionStorage.clear(); localStorage.clear();
  document.documentElement.removeAttribute("data-wait");
});

it("puts what's going on in the place of the picture when the scripts can't be had, and leaves it alone while they're only late", async () => {
  picture();
  run();
  await wait(9000);
  expect(document.querySelectorAll("h1")).toHaveLength(1);
  line = false;
  fails("script", "/assets/play-new.js");
  await wait(4000);
  expect([document.querySelector("[data-early]")!.hasAttribute("hidden"), h1()]).toEqual([true, "Something went wrong here."]);
});

it("doesn't open a page in use because of a part it can do without, and has it for the next time", async () => {
  there["/assets/table-view-new.js"] = false;
  run();
  fails("link", "/assets/table-view-new.js", "modulepreload");
  kept["/assets/table-view-new.js"] = false;
  there["/assets/table-view-new.js"] = true;
  await wait(25_000);
  expect([opened, kept["/assets/table-view-new.js"]]).toEqual([0, true]);
  // Somebody else's file, a picture, or a mistake in a script: not ours to mend.
  fails("script", "/other.js");
  window.dispatchEvent(new ErrorEvent("error", { message: "x is not a function" }));
  await wait(5000);
  expect(opened).toBe(0);
});

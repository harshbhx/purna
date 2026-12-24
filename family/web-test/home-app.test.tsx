// Purna on an iPhone's home screen, which can't see what Safari has: the app opens the family's page all the same, once and for good,
// nobody is signed in again after they signed out, and an app without a page says where theirs is.
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Kept, type Listed } from "@/components/clinic/people";
import { clearKey, getKey, setKey } from "@/lib/api";
import { inSafari, onSafari } from "@/lib/home-app";
import { HERE } from "@/lib/own";
import { pointHome } from "@/lib/point-home";
import { Family } from "@/pages/Family";
import { fakeServer, json, KEY, meOf, opened, press, refusal, roundsUntil, tabLink } from "./fake-family";
import { setReducedMotion } from "./setup";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
const usual = JSON.parse(readFileSync(resolve(__dirname, "../web/public/manifest.webmanifest"), "utf8"));
const app = (on: boolean) => { Object.defineProperty(navigator, "standalone", { configurable: true, value: on }); };
const phone = () => { Object.defineProperty(navigator, "userAgent", { configurable: true, value: IPHONE }); };
const opensWith = (hash: string) => history.replaceState(null, "", `/family${hash}`);

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); setReducedMotion(true); phone(); });
afterEach(() => {
  cleanup(); vi.unstubAllGlobals(); setReducedMotion(false); localStorage.clear(); sessionStorage.clear(); opensWith("");
  for (const k of ["standalone", "userAgent"]) Reflect.deleteProperty(navigator, k);
});

describe("What Safari makes the app with", () => {
  const link = () => document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
  const said = () => (link().href.startsWith("data:application/manifest+json,") ? JSON.parse(decodeURIComponent(link().href.slice(link().href.indexOf(",") + 1))) : null);
  beforeEach(() => { document.head.insertAdjacentHTML("beforeend", '<link rel="manifest" href="/manifest.webmanifest">'); vi.stubGlobal("fetch", async () => json(usual)); });
  afterEach(() => { link().remove(); });

  it("opens this device's page, and only for as long as it's here", async () => {
    pointHome();
    await waitFor(() => expect(link().href).toMatch(/\/manifest\.webmanifest$/));
    setKey(KEY);                                                   // a page is made after the first round
    await waitFor(() => expect(said()).not.toBeNull());
    const m = said();
    expect(m.start_url).toBe(`${location.origin}/family#home=${KEY}`);
    // It has no address of its own, so nothing in it may be half an address, and Safari wants the one it opens inside the scope.
    for (const url of [m.id, m.scope, ...m.icons.map((i: { src: string }) => i.src)]) expect(url).toMatch(new RegExp(`^${location.origin}/`));
    expect(m.start_url.startsWith(m.scope)).toBe(true);
    expect([m.name, m.display, m.icons.length]).toEqual([usual.name, "standalone", usual.icons.length]);
    clearKey();                                                    // signed out: from this moment on, no app is made with that key
    expect(link().href).toMatch(/\/manifest\.webmanifest$/);
    setKey(HERE);                                                  // a page that's only on this device has no key to give
    await new Promise((ok) => setTimeout(ok, 20));
    expect(link().href).toMatch(/\/manifest\.webmanifest$/);
  });

  it("is let in by the rule for what a page may load", () => {
    expect(readFileSync(resolve(__dirname, "../web/public/_headers"), "utf8")).toMatch(/Content-Security-Policy:[^\n]*; manifest-src 'self' data:/);
  });
});

describe("The app on the home screen", () => {
  beforeEach(() => { app(true); });

  it("opens the family's page the first time, keeps it, and doesn't leave the key in the address", async () => {
    const calls = fakeServer(() => meOf(roundsUntil(1)));
    opensWith(`#home=${KEY}`);
    render(<Family />);
    await opened();
    expect([getKey(), location.hash, document.getElementById("app-empty")]).toEqual([KEY, "", null]);
    expect(calls.every((c) => c.auth === `Bearer ${KEY}` && !c.path.includes(KEY))).toBe(true);
    // The next day it opens with the same address: it's the page it has already, so nothing is asked.
    cleanup();
    opensWith(`#home=${KEY}`);
    render(<Family />);
    await opened();
    expect(location.hash).toBe("");
  });

  it("stays signed out once somebody signed out, although its icon still names the page", async () => {
    fakeServer(() => meOf(roundsUntil(1)));
    opensWith(`#home=${KEY}`);
    render(<Family />);
    await opened();
    await press(tabLink("Family"));
    await press(screen.getByRole("button", { name: "Sign out on this device" }));
    cleanup();
    opensWith(`#home=${KEY}`);
    render(<Family />);
    expect(await screen.findByRole("heading", { name: "Is your page in Safari?" })).toBeTruthy();
    expect([getKey(), location.hash]).toEqual([null, ""]);
  });

  it("says once that the page has been deleted, and not every morning", async () => {
    const calls = fakeServer(() => meOf([]), [], { "GET /me": () => refusal("This link isn't valid any more.", 401, "bad_key") });
    opensWith(`#home=${KEY}`);
    render(<Family />);
    await waitFor(() => expect(document.getElementById("flash")).toBeTruthy());
    expect(getKey()).toBeNull();
    cleanup();
    const asked = calls.length;
    opensWith(`#home=${KEY}`);
    render(<Family />);
    expect([document.getElementById("flash"), calls.length]).toEqual([null, asked]);
  });

  it("never takes the place of a page the app has", async () => {
    setKey("O".repeat(43));
    const calls = fakeServer(() => meOf(roundsUntil(1)));
    opensWith(`#home=${KEY}`);
    render(<Family />);
    await opened();
    expect(new Set(calls.map((c) => c.auth))).toEqual(new Set([`Bearer ${"O".repeat(43)}`]));
  });
});

it("a therapist's list in Safari says how long it's kept, above all while the only key to a page is on it", () => {
  const waits = { person: { theirs: KEY } } as Listed, words = () => document.body.textContent;
  render(<Kept people={[waits]} onForgetAll={() => {}} />);
  expect(words()).toMatch(/Safari clears the list after seven days without a visit, .*So does Safari, after seven days without a visit: let them scan it soon\./);
  cleanup();
  Reflect.deleteProperty(navigator, "userAgent");                  // any other browser
  render(<Kept people={[waits]} onForgetAll={() => {}} />);
  expect(words()).not.toMatch(/Safari/);
});

it("a tab of Safari without a page says nothing about an app, and knows itself by its name", () => {
  fakeServer(() => meOf([]));
  render(<Family />);
  expect(document.getElementById("app-empty")).toBeNull();
  const chrome = "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36", crios = IPHONE.replace("Version/27.2", "CriOS/142.0"), mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15";
  expect([chrome, crios, mac, IPHONE].map((ua) => [onSafari(ua), inSafari(ua)])).toEqual([[false, false], [true, false], [true, true], [true, true]]);
});

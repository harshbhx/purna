// Android closes a browser that somebody has left, and brings its tab back later: with its history, but without what the tab had kept for
// itself. Seen in Chrome 149 on Android 14: a round that wasn't saved yet was gone, and the first screen said nothing. So the tab's own
// notes stand in its history too, and are put back from there (web/public/theme.js).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useHeldPage } from "@/hooks/use-held-page";
import { forgetAllPlayed, markSaved, readPlayed, savePlayed, unsaved } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import demo from "../web/public/demo/sessions.json";

const script = readFileSync(join(__dirname, "..", "web", "public", "theme.js"), "utf8"), round = demo[0] as unknown as SessionJson;
let page: AbortController;
/** The page opens in this tab: its first script runs, once it's sure that the one before is gone. */
function open() {
  page?.abort();
  page = new AbortController();
  const signal = page.signal, listen = Object.getPrototypeOf(window).addEventListener ?? EventTarget.prototype.addEventListener;
  vi.spyOn(window, "addEventListener").mockImplementation((k: string, f: unknown, o?: unknown) => listen.call(window, k, f, { ...(typeof o === "object" ? o : { capture: !!o }), signal }));
  new Function("location", script)({ href: "https://purna.byharsh.cv/play", origin: "https://purna.byharsh.cv", protocol: "https:", hostname: "purna.byharsh.cv", pathname: "/play", search: "", replace: vi.fn() });
  vi.mocked(window.addEventListener).mockRestore();
}
/** What Android does: the browser is closed, and the tab comes back with its history alone. */
const comesBack = () => { sessionStorage.clear(); open(); };

beforeEach(() => { vi.useFakeTimers(); sessionStorage.clear(); localStorage.clear(); history.replaceState(null, ""); open(); });
afterEach(() => { page.abort(); vi.useRealTimers(); vi.restoreAllMocks(); document.head.querySelector("meta[name=viewport]")?.remove(); });

it("brings back a round that nobody has saved yet, however soon the browser was closed after it", () => {
  savePlayed(round, false);
  comesBack();
  expect(unsaved(false).map((s) => s.sessionId)).toEqual([round.sessionId]);
});

it("brings back what else the tab knew, and leaves how deep Back is alone", () => {
  history.replaceState({ purna: 1 }, "");
  sessionStorage.setItem("purna.activeS", "240");
  document.body.click();
  vi.advanceTimersByTime(1000);
  comesBack();
  expect([sessionStorage.getItem("purna.activeS"), (history.state as { purna: number }).purna]).toEqual(["240", 1]);
});

it("never brings back what somebody has saved or taken away since, nor anything after a plain reload", () => {
  savePlayed(round, false);
  markSaved([round.sessionId]);
  document.body.click(); vi.advanceTimersByTime(1000);
  comesBack();
  expect([readPlayed().length, unsaved(false).length]).toEqual([1, 0]);

  forgetAllPlayed();
  open();                                                          // a reload: this tab still knows that it's gone
  expect(readPlayed()).toEqual([]);
  document.body.click(); vi.advanceTimersByTime(1000);
  comesBack();
  expect(readPlayed()).toEqual([]);
});

it("writes nothing into the history once another page is on its way", () => {
  const wrote = vi.spyOn(history, "replaceState"), a = Object.assign(document.createElement("a"), { href: "#there" });
  document.body.append(a);
  sessionStorage.setItem("purna.activeS", "60");
  a.click();
  expect(wrote).toHaveBeenCalledTimes(1);                           // at once, before the link takes the page away
  sessionStorage.setItem("purna.activeS", "61");
  vi.advanceTimersByTime(5000);
  expect(wrote).toHaveBeenCalledTimes(1);
  window.dispatchEvent(new Event("pagehide"));
  window.dispatchEvent(new Event("purna:tab"));
  expect(wrote).toHaveBeenCalledTimes(1);
  a.remove();
});

it("a round begins with the page at its own size, and two fingers may make it larger again after it", () => {
  const view = Object.assign(document.createElement("meta"), { name: "viewport", content: "width=device-width, initial-scale=1" }), held = () => document.documentElement.hasAttribute("data-held");
  document.head.append(view);
  vi.stubGlobal("visualViewport", { scale: 2.4 });
  const { rerender, unmount } = renderHook(({ on }) => useHeldPage(on), { initialProps: { on: false } });
  expect([held(), view.content]).toEqual([false, "width=device-width, initial-scale=1"]);
  rerender({ on: true });
  expect([held(), view.content]).toEqual([true, "width=device-width, initial-scale=1, maximum-scale=1"]);
  act(() => { vi.advanceTimersByTime(1000); });
  expect([held(), view.content]).toEqual([true, "width=device-width, initial-scale=1"]);
  rerender({ on: false });
  expect(held()).toBe(false);
  unmount();
  vi.unstubAllGlobals();
});

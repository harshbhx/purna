// The page of a round on a phone (hooks/use-held-page). Seen in Chrome 149 on Android 17: a drag down from Pause fetched the page anew and
// the round was gone, and a page that two fingers had made larger stayed so in the round, without Pause, arrows, or a part of the table.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useHeldPage } from "@/hooks/use-held-page";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.head.querySelector("meta[name=viewport]")?.remove(); });

it("begins a round with the page at its own size, and two fingers may make it larger again after it", () => {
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
});

it("is what the styles go by: no page fetched anew by a drag, no two fingers that make it larger", () => {
  const css = readFileSync(join(__dirname, "..", "web", "src", "styles.css"), "utf8");
  expect(css).toMatch(/html\[data-held\], html\[data-held\] body \{ overscroll-behavior: none; \}/);
  expect(css).toMatch(/html\[data-held\] \{ touch-action: pan-x pan-y; \}/);
});

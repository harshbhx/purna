// The screen stays on while somebody plays or watches (hooks/use-awake.ts), and again after a phone call: a browser lets the
// screen go dark as soon as the page isn't in front any more.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAwake } from "@/hooks/use-awake";

class Lock { released = false; release = async () => { this.released = true; }; }
let locks: Lock[] = [], seen: DocumentVisibilityState = "visible";
const held = () => locks.filter((l) => !l.released).length;
/** The page is left or looked at again, and the browser lets go of what it held, as browsers do. */
const turn = (to: DocumentVisibilityState) => act(async () => { seen = to; if (to === "hidden") locks.forEach((l) => { l.released = true; }); document.dispatchEvent(new Event("visibilitychange")); });

describe("the screen", () => {
  beforeEach(() => {
    locks = []; seen = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => seen);
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async () => { const l = new Lock(); locks.push(l); return l; } } });
  });
  afterEach(() => { vi.restoreAllMocks(); Reflect.deleteProperty(navigator, "wakeLock"); });

  it("stays on again after a call, asks once, and is let go when the round is over", async () => {
    const { rerender } = renderHook(({ on }) => useAwake(on), { initialProps: { on: true } });
    await act(async () => {});
    expect(held()).toBe(1);
    await turn("hidden");
    expect(held()).toBe(0);
    await turn("visible");
    await turn("visible");
    expect([held(), locks.length]).toEqual([1, 2]);
    rerender({ on: false });
    expect(held()).toBe(0);
    await turn("hidden");
    await turn("visible");
    expect(locks).toHaveLength(2);
  });
});

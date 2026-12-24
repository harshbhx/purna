// The first screen of /play for somebody who doesn't notice one side of it: Start is never only there. The live table needs
// WebGL, so a stand-in says that a lamp stands on the left of the screen, and bare wood on the right.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TableViewProps } from "@/components/purna/table/table-view";
import { SiteProvider } from "@/components/site/site";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { Play } from "@/pages/Play";
import { setReducedMotion } from "./setup";

vi.mock("@/components/purna/table/search-on-table", async (actual) => ({
  ...(await actual<typeof import("@/components/purna/table/search-on-table")>()),
  canDraw: () => true,
  LiveTable: function Stand({ find, items }: TableViewProps) { useEffect(() => { if (find) find.current = (x) => (x < 100 ? items[0] : undefined); }); return null; },
}));

const id = (i: string) => document.getElementById(i), stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const open = (side: "L" | "R" = "L") => { keepSettings({ ...USUAL, practice: false, side }); render(<SiteProvider><Play /></SiteProvider>); };
const press = (el: Element, x = 50) => act(async () => { fireEvent.click(el, { clientX: x, clientY: 300 }); });

describe("Start", () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); setReducedMotion(true); vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {}); });
  afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

  it("stands on both sides of a wide screen for whoever misses the left, and is one button to a screen reader", async () => {
    open();
    expect(id("play-start-too")!.textContent).toBe("Start");
    expect(screen.getAllByRole("button", { name: "Start" }).map((b) => b.id)).toEqual(["play-start"]);
    expect(id("play-start")!.className).toContain("max-sm:w-full");     // on a phone there's one, as wide as the screen
    await press(id("play-start-too")!);
    expect([stage(), id("play-start-too")]).toEqual(["task", null]);
  });

  it("isn't needed twice when it's the right they miss: the words and their Start are on the left", () => {
    open("R");
    expect([!!id("play-start"), id("play-start-too")]).toEqual([true, null]);
  });

  it("is what pressing a lamp in the picture does; the wood, the other buttons and the card over it do what they did", async () => {
    open();
    await press(id("play-intro")!, 200);
    await press(screen.getByRole("radio", { name: "Apples" }));
    await press(screen.getByRole("radio", { name: "Clay lamps" }));
    expect(stage()).toBe("intro");
    await press(id("along-open")!);
    await press(document.querySelector("[role=dialog]")!);
    expect(stage()).toBe("intro");
    fireEvent.keyDown(document.querySelector("[role=dialog]")!, { key: "Escape" });
    keepSettings({ ...USUAL, practice: false });
    await press(id("play-intro")!);
    expect(stage()).not.toBe("intro");
  });
});

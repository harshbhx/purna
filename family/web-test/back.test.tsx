// The Back button on /play (lib/back): one step at a time, no round lost to it, nothing piling up, and entries added only by
// something somebody pressed, because Chrome and Safari skip the others. In real Chrome: e2e/play.spec.ts.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { Play } from "@/pages/Play";
import { setReducedMotion } from "./setup";

const soon = () => new Promise((ok) => setTimeout(ok, 60)), id = (i: string) => document.getElementById(i);
const click = (i: string) => act(async () => { fireEvent.click(id(i)!); await soon(); });
const back = () => act(async () => { history.back(); await soon(); });
/** What's on the screen, and how deep the browser's history is. */
const now = () => `${document.querySelector("[data-stage]")!.getAttribute("data-stage")}${id("paused") ? " paused" : ""}${id("settings") ? " settings" : ""} ${history.state.purna}`;
const open = async (at = "/play") => { history.pushState(null, "", at); await act(async () => { render(<SiteProvider><Play /></SiteProvider>); await soon(); }); };
const finish = async () => { await click("play-end"); await waitFor(() => expect(id("comfort-fine")).toBeTruthy()); };

beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); setReducedMotion(true); keepSettings({ ...USUAL, practice: false });
  vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); });

describe("Back", () => {
  it("closes Settings, pauses a round, goes from the pause to the first screen, and adds nothing by itself", async () => {
    await open();
    const added = vi.spyOn(history, "pushState");
    await click("play-settings");
    expect(now()).toBe("intro settings 1");
    await back();
    expect(now()).toBe("intro 0");
    await click("play-start");
    expect(now()).toBe("task 2");
    const pressed = added.mock.calls.length;
    await back();
    expect(now()).toBe("task paused 1");
    expect(document.activeElement!.id).toBe("play-resume");
    await back();
    expect(now()).toBe("intro 0");
    expect(document.activeElement!.id).toBe("play-start");
    expect(sessionStorage.getItem("purna.played")).toBeNull();     // left, so it isn't a round
    expect(added.mock.calls.length).toBe(pressed);
  });

  it("goes on without an answer at the question, because the round is kept by then", async () => {
    await open();
    await click("play-start");
    await finish();
    expect(now()).toBe("feel 2");
    await back();
    expect(now()).toBe("result 1");
    expect(JSON.parse(sessionStorage.getItem("purna.played")!)).toHaveLength(1);
    await back();
    expect(now()).toBe("intro 0");
  });

  it("is as deep after four rounds as after one", async () => {
    await open();
    await click("play-start");
    const long = history.length;
    for (let i = 0; i < 4; i++) {
      await click("play-pause");
      await click("play-resume");
      await finish();
      await click("comfort-fine");
      expect(now()).toBe("result 1");
      await click("play-again");
      expect(now()).toBe("task 2");
    }
    expect(history.length).toBe(long);
  });

  it("goes back to the first screen from the lesson, and undoes Forward: there's nothing there any more", async () => {
    keepSettings(USUAL);
    await open();
    await click("play-start");
    expect(now()).toBe("practice 2");
    await back();
    expect(now()).toBe("intro 0");
    await act(async () => { history.forward(); await soon(); await soon(); });
    expect(now()).toBe("intro 0");
  });

  it("leaves a check's address behind once a usual round is chosen", async () => {
    await open("/play?check");
    await click("play-usual");
    expect(location.search).toBe("");
    expect(history.state.purna).toBe(0);
  });

  it("gives a therapist's round back when it's left from its pause", async () => {
    setKey("k".repeat(43));
    const plan = { preset: "standard", hintDelayS: 4, setAt: "2026-12-22T09:00:00.000Z", side: "R" };
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ patient: { name: "Nani" }, sessions: [], notes: [], shares: [], plan }), { status: 200 }));
    await open();
    expect(id("play-chosen")!.textContent).toContain("Your therapist chose this round");
    await click("play-start");
    await back();
    await back();
    expect(now()).toBe("intro 0");
    expect(id("play-chosen")!.textContent).toContain("Your therapist chose this round");
  });

  it("leaves Alt, Ctrl and Cmd with an arrow to the browser: that's its own Back", async () => {
    await open();
    await click("play-start");
    const table = id("play-table")!, yaw = () => table.dataset.yaw;
    for (const held of [{ altKey: true }, { metaKey: true }, { ctrlKey: true }]) expect(fireEvent.keyDown(table, { key: "ArrowLeft", ...held })).toBe(true);
    expect(yaw()).toBe("0");
    expect(fireEvent.keyDown(table, { key: "ArrowLeft" })).toBe(false);
    expect(yaw()).not.toBe("0");
  });
});

describe("Finish", () => {
  it("stands beside Pause in a usual round, in the headset's own word, and ends it at once", async () => {
    await open();
    await click("play-start");
    expect(screen.getByRole("button", { name: "Finish" }).id).toBe("play-end");
    expect(id("play-done")).toBeNull();
    expect(id("play-table")!.contains(id("play-end"))).toBe(false);  // never among the things on the table
    await finish();
    expect(JSON.parse(sessionStorage.getItem("purna.played")!)[0].near.endedBy).toBe("finish");
  });
  it("is Done in a check, and only Skip in the lesson", async () => {
    await open("/play?check");
    await click("play-start");
    expect([id("play-skip"), id("play-end"), id("play-done"), id("play-pause")].map(Boolean)).toEqual([true, false, false, false]);
    await click("play-skip");
    expect([id("play-end"), id("play-done"), id("play-pause")].map(Boolean)).toEqual([false, true, true]);
  });
});

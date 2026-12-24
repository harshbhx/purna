// /play in a browser that can't draw the live table (jsdom has no canvas), so the flat drawing stands in for it. The
// live one runs in real Chrome in e2e/play.spec.ts.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { SaveCard } from "@/components/purna/play/save-card";
import { VIEW_CM } from "@/components/purna/table/camera";
import { SearchPath } from "@/components/purna/table/search-path";
import { clearKey, getKey, setKey } from "@/lib/api";
import { yawFor } from "@/lib/look";
import { keepSettings, nextRound, readSettings, stepAfter, USUAL } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { lesson } from "@/lib/show-table";
import type { SessionJson } from "@/lib/types";
import { readUnsent } from "@/lib/unsent";
import { Play } from "@/pages/Play";
import type { Item } from "../../Assets/Scripts/Core/PurnaTypes";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const table = () => document.getElementById("play-table")!;
const stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const says = () => document.getElementById("play-says")!.textContent;
const click = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });

/** Plays until the table is up, with these settings kept on the device. */
async function round(patch: Partial<typeof USUAL> = {}) {
  keepSettings({ ...USUAL, practice: false, ...patch });
  render(<SiteProvider><Play /></SiteProvider>);
  await click("play-start");
}
async function finish() {
  await click("play-pause");
  await click("play-finish");
  await act(async () => { vi.advanceTimersByTime(1500); });
}

/** Frames that come when they're asked for, on a clock that moves by hand. */
function clock() {
  let frame: FrameRequestCallback = () => {}, ms = 1000;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
  vi.spyOn(performance, "now").mockImplementation(() => ms);
  const one = (s: number) => { ms += s * 1000; frame(0); };
  return { /** Time passes, and somebody is there. */ pass: (s: number) => act(async () => { for (; s > 0; s--) one(Math.min(1, s)); }), /** Nothing at all, and then one frame. */ gone: (s: number) => act(async () => one(s)) };
}
const seen = (state: "hidden" | "visible") => act(async () => { Object.defineProperty(document, "visibilityState", { value: state, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
const record = () => (JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[])[0];

describe("the first lesson", () => {
  it("shows a gap on either side, in any order, and never puts the whole one where it's hardest to notice", () => {
    for (const side of ["L", "R"] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 200; i++) {
        const three = lesson(side), whole = three.find((it) => it.kind === "whole")!;
        expect(three.map((it) => it.chip ?? "whole").sort()).toEqual(["L", "R", "whole"]);
        expect(new Set(three.map((it) => it.x)).size).toBe(3);
        expect(side === "R" ? whole.x : -whole.x).toBeLessThanOrEqual(0);
        for (const it of three) expect(Math.abs(it.x) + it.sizeCm / 2).toBeLessThan(VIEW_CM / 2);   // all in view without turning
        seen.add(three.slice().sort((a, b) => a.x - b.x).map((it) => it.chip ?? "whole").join());
      }
      expect(seen.size).toBe(4);
    }
  });
});

describe("a round in the browser", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    setReducedMotion(true);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); setReducedMotion(false); });

  it("turns where you look into a turn of the head the way the Lens does (positive is left)", () => {
    expect(yawFor(0)).toBe(0);
    expect(yawFor(-20)).toBeGreaterThan(16);
    expect(yawFor(20)).toBeLessThan(-16);
  });

  it("teaches the rule on three lamps the first time, one broken on each side, then sets the table and doesn't ask again", async () => {
    render(<SiteProvider><Play /></SiteProvider>);
    expect(screen.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Read this first" }).getAttribute("href")).toBe("/docs/safety");
    await click("play-start");
    expect(stage()).toBe("practice");
    expect(within(table()).getAllByRole("button")).toHaveLength(3);
    expect(says()).toBe("One of these is whole. Tap it.");
    for (const name of ["Broken on the left", "Broken on the right"]) {
      fireEvent.click(within(table()).getByRole("button", { name }));
      expect(says()).toBe("That one has a piece missing. Try another one.");
    }
    fireEvent.click(within(table()).getByRole("button", { name: "Whole" }));
    expect(says()).toBe("That’s it. Now find them all.");
    expect(within(table()).getByRole("button", { name: "Found" })).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(stage()).toBe("task");
    expect(within(table()).getAllByRole("button")).toHaveLength(16);
    expect(readSettings().practice).toBe(false);
  });

  it("reaches only what's in view, then asks how it felt, then shows the search; nothing leaves the browser", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await round({ level: "standard" });
    const all = within(table()).getAllByRole("button"), near = all.filter((d) => d.getAttribute("tabindex") === "0");
    expect(all).toHaveLength(24);
    expect(near.length).toBeGreaterThan(0);
    expect(near.length).toBeLessThan(24);
    fireEvent.keyDown(table(), { key: "ArrowLeft" });
    expect(Number(table().dataset.yaw)).toBeGreaterThan(0);
    const whole = near.find((d) => d.getAttribute("aria-label") === "Whole")!;
    fireEvent.click(whole);
    expect(whole.getAttribute("aria-label")).toBe("Found");
    expect(table().dataset.lit).toBe("1");

    await finish();
    expect(screen.getByRole("heading", { name: "How did that feel?" })).toBeTruthy();
    await click("comfort-fine");
    expect(stage()).toBe("result");
    expect(document.getElementById("result-h")!.textContent).toMatch(/^You found 1 on the (left\. The right|right\. The left) is still waiting\.$/);
    expect(document.getElementById("play-measures")!.textContent).toContain("Left vs right");
    expect(document.querySelector("#play-replay svg")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Show a therapist" }).getAttribute("href")).toBe("/doctor#played");
    const saved = JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[];
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ schema: "purna.session.v1", comfort: "fine" });
    expect(saved[0].head.attention).toHaveLength(14);
    expect(saved[0].lensVersion).toMatch(/-web$/);                                 // the therapist is told the view turned, not the head
    expect(fetchSpy).not.toHaveBeenCalled();
    // Play again goes straight to a new table.
    await click("play-again");
    expect(stage()).toBe("task");
  });

  it("puts safety first when someone feels dizzy: advice, no new round, and an easier one next time", async () => {
    await round({ level: "auto" });
    await finish();
    await click("comfort-dizzy");
    expect(stage()).toBe("feel");
    expect(document.getElementById("dizzy-advice")!.textContent).toContain("call your local emergency number");
    expect(document.activeElement!.id).toBe("dizzy-advice");         // the button that was pressed is gone: a screen reader goes on here
    await click("play-see");
    expect(screen.getByRole("alert").textContent).toContain("These can be signs of a stroke");
    expect(document.getElementById("play-again")).toBeNull();
    expect(nextRound("auto", JSON.parse(sessionStorage.getItem("purna.played")!))).toEqual({ preset: "easy", hintDelayS: 6 });
  });

  it("takes Dizzy back when it was a slip of the finger, and asks again", async () => {
    const kept = () => (JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[]).map((s) => s.comfort);
    await round();
    await finish();
    await click("comfort-dizzy");
    expect(kept()).toEqual(["dizzy"]);
    fireEvent.click(screen.getByRole("button", { name: "I pressed the wrong one" }));
    expect([stage(), document.activeElement!.id, kept()]).toEqual(["feel", "feel-h", [undefined]]);
    await click("comfort-tired");
    expect([stage(), kept()]).toEqual(["result", ["tired"]]);
    expect(document.getElementById("play-again")).toBeTruthy();
  });

  it("answers the keyboard: says what's picked, whole or broken, and has the keys on the screen from the first press", async () => {
    await round();
    const heard = () => document.getElementById("play-picked")!.textContent!, keys = () => document.getElementById("play-keys")?.textContent;
    const press = (key: string) => { fireEvent.keyDown(table(), { key }); return heard(); }, until = (what: RegExp) => { for (let i = 0; i < 16 && !what.test(press("ArrowDown")); i++) { /* on to the next one */ } return heard().trim(); };
    expect([heard(), keys()]).toEqual(["", undefined]);
    const some = Array.from({ length: 6 }, () => press("ArrowDown"));
    for (const [i, words] of some.entries()) { expect(words.trim()).toMatch(/^(Whole|Broken on the (left|right))$/); if (i) expect(words).not.toBe(some[i - 1]); }   // never the same twice, or it isn't said
    expect(keys()).toBe("The left and right arrow keys look around, up and down pick a lamp, Enter lights it, and P pauses.");
    expect(until(/Whole/)).toBe("Whole");
    expect([press("Enter").trim(), table().dataset.lit]).toEqual(["Found", "1"]);
    expect([press("ArrowUp"), press("ArrowDown").trim()][1]).toBe("Found");
    expect(until(/Broken/)).toMatch(/^Broken on the/);
    expect([press("Enter").trim(), table().dataset.lit]).toEqual([expect.stringMatching(/^Broken on the/), "1"]);
    fireEvent.pointerDown(table());
    expect(keys()).toBeUndefined();                                                    // a finger or the mouse again
  });

  it("pauses from the button or the keyboard, and lights nothing while paused", async () => {
    await round();
    await click("play-pause");
    expect(screen.getByRole("dialog", { name: "Paused" })).toBeTruthy();
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    expect(table().dataset.lit).toBe("0");
    fireEvent.keyDown(document.getElementById("paused")!, { key: "Escape" });
    expect(table().dataset.paused).toBe("false");
  });

  it("has the rule on the pause, for whatever is on the table, and says that the round waits", async () => {
    await round();
    await click("play-pause");
    const paused = () => document.getElementById("paused")!;
    expect(document.getElementById(paused().getAttribute("aria-describedby")!)!.textContent).toBe("Find the whole lamps. Leave the broken ones.");
    expect(paused().textContent).toContain("Take your time. The round waits for you.");
    cleanup();
    await round({ theme: "cups" });
    await click("play-pause");
    expect(paused().textContent).toContain("Find the whole cups. Leave the rest.");
  });

  it("asks to keep it right after the sentence, and has another round under that", async () => {
    await round();
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    await finish();
    await click("comfort-fine");
    const order = [...document.querySelectorAll("#result-h, #play-again, #play-things, #save, #play-share")].map((e) => e.id);
    expect(order).toEqual(["result-h", "save", "play-again", "play-share"]);
    expect(document.getElementById("petals-say")!.textContent).toBe("A petal for each one found. The dashed ones are still waiting.");
  });

  it("has the five things to choose from where another round is the one thing to do, and keeps what was played on the table", async () => {
    await round();
    await finish();
    await click("comfort-fine");
    fireEvent.click(within(document.getElementById("play-things")!).getByRole("radio", { name: "Teacups" }));
    expect(table().dataset.theme).toBe("lamps");
    await click("play-again");
    expect(stage()).toBe("practice");                                                  // a new thing, a new rule to learn
    expect(table().dataset.theme).toBe("cups");
  });

  it("offers nothing to keep or send when they stop with nothing found, and asks to keep the round, not a flower, when the time ran out", async () => {
    await round();
    await finish();
    await click("comfort-fine");
    expect(document.getElementById("result-h")!.textContent).toBe("Thank you for practising.");
    expect([document.getElementById("save"), document.getElementById("play-share")]).toEqual([null, null]);
    expect(document.getElementById("play-again")).toBeTruthy();
    cleanup();
    const { pass } = clock();
    await round();
    await pass(91);
    await act(async () => { vi.advanceTimersByTime(3000); });
    await act(async () => { vi.advanceTimersByTime(3000); });
    await click("comfort-fine");
    expect(document.getElementById("save-open")!.textContent).toBe("Keep this round");
    expect(document.getElementById("play-share")).toBeNull();
  });

  it("ends by itself once everything is found, and only once even if a frame comes before the page has redrawn", async () => {
    let frame: FrameRequestCallback = () => {};
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
    await round();
    for (const lamp of within(table()).getAllByRole("button", { name: "Whole" })) fireEvent.click(lamp);
    expect(table().dataset.lit).toBe("8");
    await act(async () => { frame(0); frame(0); frame(0); });
    expect(JSON.parse(sessionStorage.getItem("purna.played")!)).toHaveLength(1);
    await act(async () => { vi.advanceTimersByTime(1500); });
    await click("comfort-fine");
    expect(document.getElementById("result-h")!.textContent).toBe("You found them all, on both sides.");
  });

  it("says that the round is over when its time is up, for long enough to read, and only then asks how it felt", async () => {
    const { pass } = clock();
    await round();
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    await pass(89);
    expect(says()).not.toContain("the end");
    await pass(2);
    expect(says()!.trim()).toBe("That’s the end of this round. Well done.");
    expect(document.getElementById("play-pause")).toBeNull();                          // nothing left to press, and nothing lights
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    expect(table().dataset.lit).toBe("1");
    await act(async () => { vi.advanceTimersByTime(2000); });
    expect(stage()).toBe("task");
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(stage()).toBe("feel");
    expect(JSON.parse(sessionStorage.getItem("purna.played")!)[0].near).toMatchObject({ endedBy: "timeout" });
  });

  it("waits when nobody was there: a frame that comes minutes later finds it paused, from the moment they left", async () => {
    const { pass, gone } = clock();
    await round();
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    await pass(8);
    await gone(3);                                                                    // a slow moment isn't leaving
    expect(document.getElementById("paused")).toBeNull();
    await gone(2 * 3600);
    expect(document.getElementById("paused-h")!.textContent).toBe("Paused");
    expect([table().dataset.paused, document.activeElement?.id]).toEqual(["true", "play-resume"]);
    await click("play-resume");
    await pass(4);
    expect(stage()).toBe("task");
    await finish();
    expect(record()).toMatchObject({ durationS: 15, rest: { pauses: 2, pausedS: 7200 }, near: { endedBy: "finish" } });       // the second pause is Finish's
    expect(record().near.leftHits + record().near.rightHits).toBe(1);
  });

  it("waits as soon as another tab or a call hides the page", async () => {
    const { pass, gone } = clock();
    await round();
    await pass(5);
    await seen("hidden");
    expect(document.getElementById("paused")).toBeTruthy();
    await seen("visible");
    await gone(120);
    expect(document.getElementById("paused")).toBeTruthy();
    await click("play-resume");
    await pass(1);
    expect(document.getElementById("paused")).toBeNull();
    await finish();
    expect(record()).toMatchObject({ durationS: 6, rest: { pauses: 2, pausedS: 120 } });
    await seen("hidden");                                                              // the question can wait by itself
    await seen("visible");
    expect(stage()).toBe("feel");
  });

  it("is over, not paused, when the last one was found just before they left", async () => {
    const { pass, gone } = clock();
    await round();
    await pass(2);
    for (const lamp of within(table()).getAllByRole("button", { name: "Whole" })) fireEvent.click(lamp);
    await gone(600);
    expect(document.getElementById("paused")).toBeNull();
    expect(record()).toMatchObject({ durationS: 2, near: { endedBy: "complete", leftHits: 4, rightHits: 4 } });
    expect(record().rest).toBeUndefined();
  });

  it("doesn't take a slow start for somebody who left, and not for time to look either", async () => {
    for (const s of [6, 3600]) {                                                      // a slow phone; the lid closed right after Start
      const { pass, gone } = clock();
      await round();
      await gone(s);
      expect([stage(), document.getElementById("paused")]).toEqual(["task", null]);
      await pass(3);
      await finish();
      expect(record()).toMatchObject({ durationS: 3, cues: { hint1: 0 }, near: { endedBy: "finish" } });
      cleanup();
    }
  });

  it("waits when they leave between the lesson and the table, as for a call, and counts nothing of it", async () => {
    const { pass, gone } = clock();
    render(<SiteProvider><Play /></SiteProvider>);
    await click("play-start");
    fireEvent.click(within(table()).getByRole("button", { name: "Whole" }));
    await seen("hidden");
    await act(async () => { vi.advanceTimersByTime(2000); });                          // the table comes, and nobody sees it
    await seen("visible");
    await gone(600);
    expect([stage(), table().dataset.paused, document.activeElement?.id]).toEqual(["task", "true", "play-resume"]);
    await click("play-resume");
    await pass(3);
    await finish();
    expect(record()).toMatchObject({ durationS: 3, cues: { hint1: 0, hint2: 0 }, near: { endedBy: "finish" } });
  });

  it("asks at once when they finish it themselves: they know it's over", async () => {
    await round();
    await click("play-pause");
    await click("play-finish");
    expect(document.body.textContent).not.toContain(PLAY.en.ended);
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(stage()).toBe("feel");
  });

  it("goes straight to the table on Challenge: its drifting lamps are for glasses, and the record says they weren't shown", async () => {
    const clean = (id: string): SessionJson => ({ ...demo[0], sessionId: id, comfort: "fine", settings: { ...demo[0].settings, preset: "hard", hintDelayS: 10 }, near: { ...demo[0].near, leftHits: 8, leftTotal: 8, rightHits: 8, rightTotal: 8 }, cues: { ...demo[0].cues, hint1: 0, hint2: 0 } });
    sessionStorage.setItem("purna.played", JSON.stringify([clean("b"), clean("a")]));
    await round({ level: "auto" });
    expect(table().dataset.phase).toBe("near");
    expect(within(table()).getAllByRole("button")).toHaveLength(40);
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    expect(table().dataset.lit).toBe("1");
    await finish();
    await click("comfort-fine");
    const s = (JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[])[0];
    expect(s.settings).toMatchObject({ preset: "challenge", hintDelayS: 10, drift: false });
    expect(s.drift).toBeNull();
    expect(s.near.leftHits + s.near.rightHits).toBe(1);
  });

  it("suggests a rest after ten minutes in one sitting", async () => {
    sessionStorage.setItem("purna.activeS", "640");
    await round();
    await finish();
    await click("comfort-tired");
    expect(document.getElementById("break-due")!.textContent).toContain("about ten minutes");
    expect(document.getElementById("play-result")?.textContent ?? document.body.textContent).toContain("The next round stays at the same level.");
  });

  it("says one plain line at the end when the therapist asked for that", async () => {
    await round({ simple: true });
    fireEvent.click(within(table()).getAllByRole("button", { name: "Whole" })[0]);
    await finish();
    await click("comfort-fine");
    expect(document.getElementById("play-simple")!.textContent).toBe("You found 1 today. Well done.");
    expect(document.getElementById("play-replay")).toBeNull();
  });

  it("speaks the visitor's language all the way through", async () => {
    localStorage.setItem("purna.lang", "es");
    keepSettings({ ...USUAL, practice: false });
    const text = await (await import("@/lib/site-text")).loadText("es");
    render(<SiteProvider first={text}><Play /></SiteProvider>);
    expect(screen.getByRole("heading", { level: 1, name: "Encuentra las lámparas enteras." })).toBeTruthy();
    await click("play-start");
    expect(within(table()).getAllByRole("button", { name: "Entera" }).length).toBeGreaterThan(0);
    await finish();
    await click("comfort-tired");
    expect(document.getElementById("play-measures")!.textContent).toContain("Cómo se sintió");
  });
});

describe("a round that somebody watches", () => {
  /** The line to the room, with the room played by the test. */
  class Line {
    static last: Line;
    readyState = 1; sent: string[] = []; onopen?: () => void; onmessage?: (e: { data: string }) => void;
    constructor() { Line.last = this; }
    send(t: string) { this.sent.push(t); }
    close() { this.readyState = 3; }
    says(m: unknown) { return act(async () => { this.onmessage?.({ data: JSON.stringify(m) }); }); }
  }
  const asks = (ask: string) => Line.last.says({ k: "ask", ask });
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    setReducedMotion(true);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
    vi.stubGlobal("WebSocket", Line);
    vi.stubGlobal("fetch", async () => Response.json({ room: "KMPRTW", key: "k".repeat(43), until: "" }, { status: 201 }));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); setReducedMotion(false); history.replaceState(null, "", "/"); });
  /** Shares the first screen, then starts; somebody watches from the first moment. */
  async function shared(at = "/play") {
    history.replaceState(null, "", at);
    keepSettings({ ...USUAL, practice: false });
    render(<SiteProvider><Play /></SiteProvider>);
    await click("along-open");
    await Line.last.says({ k: "here", n: 1, fresh: true });
    await act(async () => { fireEvent.keyDown(document.getElementById("along-card")!, { key: "Escape" }); });
    await click("play-start");
    await act(async () => { vi.advanceTimersByTime(100); });
  }

  it("isn't ended by them in the middle, only from a pause", async () => {
    await shared();
    expect(stage()).toBe("task");
    for (let i = 0; i < 3; i++) await asks("finish");
    expect([stage(), document.getElementById("play-paused")]).toEqual(["task", null]);
    await asks("pause");
    expect(document.getElementById("play-resume")).toBeTruthy();
    await asks("go");
    await asks("finish");
    expect(document.getElementById("play-resume")).toBeNull();
    expect(says()).not.toContain("finished the round");
    await asks("pause");
    await asks("finish");
    expect(says()).toContain("Whoever is watching finished the round.");
    await act(async () => { vi.advanceTimersByTime(4000); });
    expect(stage()).toBe("feel");
  });
  it("and a check is never ended by them, paused or not", async () => {
    await shared("/play?check");
    if (stage() === "practice") { await act(async () => { fireEvent.click(within(table()).getByRole("button", { name: "Whole" })); }); await act(async () => { vi.advanceTimersByTime(2000); }); }
    expect(within(table()).getAllByRole("button")).toHaveLength(40);
    await asks("finish");
    await asks("pause");
    await asks("finish");
    expect(stage()).toBe("task");
    expect(document.getElementById("play-resume")).toBeTruthy();
    await asks("go");
    expect(document.getElementById("play-resume")).toBeNull();
  });
});

describe("the settings", () => {
  beforeEach(() => localStorage.clear());

  it("stay on the device, except Feel neglect, and ignore anything that isn't a choice", () => {
    keepSettings({ ...USUAL, side: "R", theme: "cups", large: true, neglect: "strong" });
    expect(readSettings()).toEqual({ ...USUAL, side: "R", theme: "cups", large: true });
    localStorage.setItem("purna.settings", JSON.stringify({ side: "up", level: "easy", bellVolume: 7, extra: 1 }));
    expect(readSettings()).toEqual({ ...USUAL, level: "easy" });
    localStorage.setItem("purna.settings", "{not json");
    expect(readSettings()).toEqual(USUAL);
  });

  it("with Feel neglect on, a round is nobody's practice: it isn't kept, and the next one's Save doesn't take it along", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    sessionStorage.clear(); setReducedMotion(true);
    vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {});
    const on = (id: string) => !!document.getElementById(id), light = async (n: number) => { for (let i = 0; i < n; i++) await act(async () => { fireEvent.click(within(table()).getAllByRole("button", { name: "Whole", hidden: true })[0]); }); };
    keepSettings({ ...USUAL, practice: false });
    render(<SiteProvider><Play /></SiteProvider>);
    const feel = async (name: string) => { await click("play-settings"); fireEvent.click(within(document.getElementById("settings")!).getByRole("radio", { name })); await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Done" })); vi.advanceTimersByTime(500); }); };
    // A daughter wants to know what it's like.
    await feel("Strong");
    await click("play-start"); await light(2); await finish(); await click("comfort-dizzy"); await click("play-see");
    expect(document.getElementById("neglect-explained")!.textContent).toContain("This round isn’t kept: it was yours, not theirs.");
    expect([on("save"), on("save-open"), on("play-doctor"), on("play-again")]).toEqual([false, false, false, false]);
    expect(sessionStorage.getItem("purna.played")).toBeNull();
    // Then her father plays.
    cleanup();
    keepSettings({ ...USUAL, practice: false });
    render(<SiteProvider><Play /></SiteProvider>);
    await click("play-start"); await light(3); await finish(); await click("comfort-fine");
    await click("save-open");
    expect(on("save-also")).toBe(false);
    expect((JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[]).map((r) => r.near.leftHits + r.near.rightHits)).toEqual([3]);
    vi.useRealTimers(); vi.unstubAllGlobals(); setReducedMotion(false);
  });

  it("start with what anyone may want, end with what only a therapist looks for, and say nothing in small print", async () => {
    keepSettings({ ...USUAL, practice: false });
    render(<SiteProvider><Play /></SiteProvider>);
    await click("play-settings");
    const sheet = document.getElementById("settings")!, at = (words: string) => { const i = sheet.textContent!.indexOf(words); expect(i, words).toBeGreaterThan(-1); return i; };
    const order = ["On the table", "Large and clear", "Read the words aloud", "Bell", "Which side gets missed?", "How much to find", "Look to pick", "Feel neglect", "For therapists", "Beam only", "line halving"].map(at);
    expect(order).toEqual(order.slice().sort((a, b) => a - b));
    expect(sheet.innerHTML).not.toMatch(/text-\[1[0-5](\.\d+)?px\]/);
  });

  it("open as one panel, teach the rule again for a new object, and go back to the usual in one press", async () => {
    keepSettings({ ...USUAL, practice: false });
    render(<SiteProvider><Play /></SiteProvider>);
    expect(document.getElementById("settings-usual")).toBeNull();
    await click("play-settings");
    fireEvent.click(screen.getByRole("radio", { name: "Apples" }));
    fireEvent.click(screen.getByRole("radio", { name: "Beam only" }));
    expect(screen.queryByRole("radio", { name: "Loud" })).toBeNull();                 // no bell, no loudness
    expect(readSettings()).toMatchObject({ theme: "apples", cueMode: "light", practice: true });
    await click("settings-usual");
    expect(readSettings()).toEqual({ ...USUAL, practice: true });
    await click("settings-done");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the automatic level", () => {
  const as = (preset: string, left: number, hints: number, comfort: SessionJson["comfort"] = "fine") => {
    const s = structuredClone(demo[0]);
    s.settings.preset = preset as SessionJson["settings"]["preset"];
    s.settings.hintDelayS = 6;
    s.near = { ...s.near, leftHits: left, leftTotal: 6, rightHits: 6, rightTotal: 6 };
    s.cues = { ...s.cues, hint1: hints, hint2: 0 };
    s.comfort = comfort;
    return s;
  };
  it("starts easy, goes up after two clean rounds, down after a hard one, and leaves a chosen level alone", () => {
    expect(nextRound("auto", [])).toEqual({ preset: "easy", hintDelayS: 6 });
    expect(stepAfter("auto", [as("easy", 6, 0)])).toBeNull();
    expect(stepAfter("auto", [as("easy", 6, 0), as("easy", 6, 0)])).toBe("more");
    expect(stepAfter("auto", [as("standard", 1, 4)])).toBe("fewer");
    expect(stepAfter("auto", [as("standard", 6, 0, "tired"), as("standard", 6, 0)])).toBeNull();
    expect(nextRound("hard", [as("standard", 1, 4)])).toEqual({ preset: "hard", hintDelayS: 6 });
    expect(stepAfter("hard", [as("easy", 6, 0), as("easy", 6, 0)])).toBeNull();
    const top = as("hard", 6, 0);
    top.settings.hintDelayS = 10;
    expect(nextRound("auto", [top, top])).toEqual({ preset: "challenge", hintDelayS: 10 });
    expect(stepAfter("auto", [top, top])).toBe("more");
  });
});

describe("a round with a family page on this device", () => {
  const KEY = "k".repeat(43);
  const asked = (me: object) => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => { calls.push(`${init.method} ${url}`); return new Response(JSON.stringify({ patient: { name: "Nani" }, sessions: [], notes: [], shares: [], plan: null, ...me }), { status: 200 }); });
    return calls;
  };
  const kept = () => JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[];
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); setKey(KEY); setReducedMotion(true); });
  afterEach(() => { vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); });
  const open = async (me: object) => {
    const calls = asked(me);
    keepSettings({ ...USUAL, practice: false });
    await act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
    return calls;
  };
  const end = async () => { await click("play-pause"); await click("play-finish"); await waitFor(() => expect(stage()).toBe("feel")); await click("comfort-fine"); };
  const plan = { preset: "standard", hintDelayS: 4, setAt: "2026-12-22T09:00:00.000Z", side: "R", cueMode: "light", adaptiveDelay: false, bellVolume: "loud", feedback: "simple" };

  it("plays the one the therapist chose, says so first, and goes back to the usual one after it", async () => {
    expect(await open({ plan })).toEqual(["GET /api/v1/me"]);
    expect(document.getElementById("play-chosen")!.textContent).toContain("Your therapist chose this round: Standard, with a hint after 4 seconds.");
    await click("play-start");
    expect(within(table()).getAllByRole("button")).toHaveLength(24);
    expect(table().dataset.side).toBe("R");
    await end();
    expect(kept()[0].settings).toMatchObject({ preset: "standard", hintDelayS: 4, side: "R", cueMode: "light", adaptiveDelay: false, bellVolume: "loud", feedback: "simple" });
    expect(document.getElementById("play-simple")).toBeTruthy();
    expect(readSettings()).toEqual({ ...USUAL, practice: false });                  // this device's own settings never change
    await click("play-again");
    expect(table().dataset.side).toBe("L");
    await end();
    expect(kept()[0].settings).toMatchObject({ side: "L", cueMode: "both", bellVolume: "normal", feedback: "replay" });
  });

  it("can be the usual round instead, in one press; Settings says the therapist's round comes first", async () => {
    await open({ plan });
    await click("play-settings");
    expect(document.getElementById("settings-chosen")!.textContent).toContain("chosen by the therapist");
    await click("settings-done");
    await click("play-usual");
    expect(document.getElementById("play-chosen")).toBeNull();
    expect(document.activeElement!.id).toBe("play-start");
    await click("play-start");
    expect(table().dataset.side).toBe("L");
  });

  it("goes on from the level they reached on other days, not from the start", async () => {
    const clean = (id: string, day: number) => ({ id, startedAt: `2026-12-${day}T09:00:00.000Z`, preset: "standard", hintDelayS: 6, summary: "", leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 0, side: "L", comfort: "fine" });
    await open({ sessions: [clean("b", 21), clean("a", 20)] });
    await click("play-start");
    expect(within(table()).getAllByRole("button")).toHaveLength(32);
    await end();
    expect(kept()[0].settings.preset).toBe("hard");
  });

  it("still plays when the page can't be reached", async () => {
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    keepSettings({ ...USUAL, practice: false });
    await act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
    await click("play-start");
    expect(within(table()).getAllByRole("button")).toHaveLength(16);
  });
});

describe("Save", () => {
  const KEY = "k".repeat(43);
  beforeEach(() => clearKey());
  afterEach(() => { vi.unstubAllGlobals(); clearKey(); });
  const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const server = (on: (path: string, body: any, init: RequestInit) => Response) => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => { const path = url.replace("/api/v1", ""); calls.push(`${init.method} ${path}`); return on(path, init.body ? JSON.parse(String(init.body)) : null, init); });
    return calls;
  };

  it("sends nothing until it's pressed, then makes a family page from a name alone", async () => {
    let sent: any = null;
    const calls = server((path, body) => {
      if (path === "/sessions") { sent = body; return answer(201, { pairCode: "7K3 P9W" }); }
      expect(body).toEqual({ code: "7K3 P9W", name: "Nani", key: expect.stringMatching(/^[\w-]{43}$/) });
      return answer(200, { familyKey: KEY, patient: { name: "Nani" } });
    });
    render(<SaveCard session={demo[0]} t={PLAY.en} />);
    expect(calls).toEqual([]);
    // Before anything is sent it says where it goes, and on what condition. Reading more doesn't lose the round.
    expect(document.getElementById("save-goes")!.textContent).toBe("It goes to Purna’s server, maybe in another country. Save it only if whoever played agrees. Privacy");
    const more = screen.getByRole("link", { name: "Privacy" });
    expect([more.getAttribute("href"), more.getAttribute("target")]).toEqual(["/docs/privacy", "_blank"]);
    fireEvent.change(screen.getByLabelText(PLAY.en.saveName), { target: { value: " Nani " } });
    fireEvent.submit(document.querySelector("#save form")!);
    await screen.findByText(PLAY.en.saved("Nani"));
    expect(calls).toEqual(["POST /sessions", "POST /pair"]);
    expect(sent.deviceId).toMatch(/^[0-9a-f]{32}$/);
    expect(sent.session).toEqual(demo[0]);
    expect(getKey()).toBe(KEY);
    expect(screen.getByRole("link", { name: "Open the page" }).getAttribute("href")).toBe("/family");
  });

  it("adds the round to the page this device already has, with one press", async () => {
    setKey(KEY);
    const calls = server((path, _body, init) => {
      expect((init.headers as Record<string, string>).authorization).toBe("Bearer " + KEY);
      return path === "/me" ? answer(200, { patient: { name: "Nani" }, sessions: [], notes: [], shares: [] }) : answer(201, { sessionId: demo[0].sessionId });
    });
    render(<SaveCard session={demo[0]} t={PLAY.en} />);
    const save = await screen.findByRole("button", { name: PLAY.en.saveTo("Nani") });
    expect(document.getElementById("save-goes")).toBeTruthy();      // this one is sent as well
    fireEvent.click(save);
    await screen.findByText(PLAY.en.saved("Nani"));
    expect(calls).toEqual(["GET /me", "POST /me/import"]);
  });

  it("offline, keeps the round here and never makes a second page over the one they have", async () => {
    setKey(KEY);
    vi.stubGlobal("fetch", async () => { throw new TypeError("offline"); });
    render(<SaveCard session={demo[0]} t={PLAY.en} />);
    await waitFor(() => expect((document.getElementById("save-go") as HTMLButtonElement).disabled).toBe(false));
    expect(screen.queryByLabelText(PLAY.en.saveName)).toBeNull();
    fireEvent.click(document.getElementById("save-go")!);
    expect((await screen.findByRole("status")).textContent).toBe("Kept on this device for now. It goes to the family’s page when you’re back online.");
    expect(readUnsent().map((u) => [u.session.sessionId, u.auth])).toEqual([[demo[0].sessionId, KEY]]);
    expect(getKey()).toBe(KEY);
  });

  it("says so when the server doesn't know this device's key, and makes a new page in its place only when it's asked to", async () => {
    localStorage.clear();
    setKey(KEY);
    localStorage.setItem("purna.here", JSON.stringify({ of: KEY.slice(0, 8), links: { sh_1: "T".repeat(43) } }));
    const MADE = "m".repeat(43);
    let known = false;
    const calls = server((path) => (path === "/sessions" ? answer(201, { pairCode: "PETAL-7K3P" }) : path === "/pair" ? answer(200, { familyKey: MADE, patient: { name: "Nani" } })
      : !known ? answer(401, { error: { code: "bad_key", message: "gone" } }) : path === "/me" ? answer(200, { patient: { name: "Papa" }, sessions: [] }) : answer(201, {})));
    const first = render(<SaveCard session={demo[0]} t={PLAY.en} />);
    expect((await screen.findByRole("status")).textContent).toBe(PLAY.en.shut);
    expect(screen.queryByLabelText(PLAY.en.saveName)).toBeNull();
    // The server's mistake: pressing again puts it on the page this device has.
    known = true;
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Try again" })); });
    expect(await screen.findByText(PLAY.en.saved("Papa"))).toBeTruthy();
    expect([getKey(), calls]).toEqual([KEY, ["GET /me", "GET /me", "POST /me/import"]]);
    first.unmount();

    // It's really gone: a new page, because somebody says so, and only then does the old key go.
    known = false;
    render(<SaveCard session={demo[0]} t={PLAY.en} />);
    await screen.findByText(PLAY.en.shut);
    fireEvent.click(screen.getByRole("button", { name: PLAY.en.save }));
    fireEvent.change(screen.getByLabelText(PLAY.en.saveName), { target: { value: "Nani" } });
    expect(getKey()).toBe(KEY);
    await act(async () => { fireEvent.submit(document.querySelector("#save form")!); });
    expect(await screen.findByText(PLAY.en.saved("Nani"))).toBeTruthy();
    expect([getKey(), localStorage.getItem("purna.here")]).toEqual([MADE, null]);
  });

  it("a round never goes to another page than the one whose name is on the button", async () => {
    const OTHER = "o".repeat(43);
    setKey(KEY);
    const calls = server((path, _b, init) => (path === "/me" ? answer(200, { patient: { name: (init.headers as Record<string, string>).authorization.endsWith(OTHER) ? "Nani" : "Papa" }, sessions: [] }) : answer(201, {})));
    render(<SaveCard session={demo[0]} t={PLAY.en} known="Papa" />);
    setKey(OTHER);                                                               // a link was opened in another tab meanwhile, and the other page chosen
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: PLAY.en.saveTo("Papa") })); });
    expect(calls).toEqual(["GET /me"]);
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: PLAY.en.saveTo("Nani") })); });
    expect(await screen.findByText(PLAY.en.saved("Nani"))).toBeTruthy();
    expect(calls).toEqual(["GET /me", "POST /me/import"]);
  });
});

describe("the search, drawn on the table", () => {
  const it4 = (id: number, kind: Item["kind"] = "whole") => ({ id, kind }) as Item;
  const place = { w: 560, h: 396, at: new Map([1, 2, 3, 4].map((id) => [id, { x: id * 100, y: 100, r: 20 }])) };
  it("numbers what was found in order, and rings what's still waiting once the line is done", () => {
    const items = [it4(1), it4(2), it4(3), it4(4, "chipped")];
    const { container, rerender } = render(<SearchPath place={place} order={[2, 1]} shown={1} items={items} label="Your search" />);
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual(["1"]);
    expect(container.querySelectorAll(".missed")).toHaveLength(0);
    rerender(<SearchPath place={place} order={[2, 1]} shown={2} items={items} label="Your search" />);
    expect([...container.querySelectorAll("text")].map((t) => t.textContent)).toEqual(["1", "2"]);
    expect(container.querySelectorAll(".step-draws")).toHaveLength(1);
    expect(container.querySelectorAll(".missed")).toHaveLength(1);               // the whole one, never the broken one
    expect(screen.getByRole("img", { name: "Your search" })).toBeTruthy();
  });
});

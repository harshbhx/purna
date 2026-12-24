// The first round, from a link somebody was sent to a reason to come back: it says how it ends once there's no more help to come, it can
// be read in their own language, saving asks for one word, and it ends with a time for the next one.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Result } from "@/components/purna/play/result";
import { SaveCard } from "@/components/purna/play/save-card";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { googleOnce, makeOnce } from "@/lib/calendar";
import { readHere } from "@/lib/here";
import { LANGS } from "@/lib/lang";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { PLAY, sentenceOf } from "@/lib/play-text";
import { addActive, readActive } from "@/lib/round";
import { resultAloud } from "@/lib/spoken";
import { today } from "@/lib/ten-minutes";
import type { SessionJson } from "@/lib/types";
import { learn } from "@/lib/words/learn";
import { Play } from "@/pages/Play";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const t = PLAY.en, demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const id = (x: string) => document.getElementById(x), click = (x: string) => act(async () => { fireEvent.click(id(x)!); });
const table = () => id("play-table")!, stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage"), says = () => id("play-says")!.textContent!.trim();
const record = () => (JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[])[0];
/** Frames that come when they're asked for, on a clock that moves by hand. */
function clock() {
  let frame: FrameRequestCallback = () => {}, ms = 1000;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
  vi.spyOn(performance, "now").mockImplementation(() => ms);
  return (s: number) => act(async () => { for (; s > 0; s -= 0.5) { ms += 500; frame(0); vi.advanceTimersByTime(500); } });
}
const found = (l: number, r: number): SessionJson => { const s = demo[0]; return { ...s, settings: { ...s.settings, feedback: "replay", check: undefined }, near: { ...s.near, leftHits: l, leftTotal: 4, rightHits: r, rightTotal: 4 } } as SessionJson; };

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  setReducedMotion(true);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.stubGlobal("requestAnimationFrame", () => 0);
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); setReducedMotion(false); clearKey(); });

/** A round on Easy, whatever is asked of it; the whole ones on each side of the table, in view or not. */
async function round(patch: Partial<typeof USUAL> = {}, address = "/play") {
  history.replaceState(null, "", address);
  keepSettings({ ...USUAL, practice: false, ...patch });
  render(<SiteProvider><Play /></SiteProvider>);
  await click("play-start");
}
const whole = () => within(table()).queryAllByRole("button", { name: "Whole", hidden: true });
const bright = () => ["look-left", "look-right"].map((x) => id(x)!.dataset.bright === "true");

describe("somebody who misses a whole side", () => {
  it("isn't left in silence: after the bell and the light it says how to look along the table, then how a round ends, and Done ends it", async () => {
    const pass = clock();
    await round();
    await act(async () => { fireEvent.click(whole()[0]); });
    expect(bright()).toEqual([false, false]);
    await pass(7);
    expect(says()).toMatch(/^A bell rings from the left\.$/);
    expect(bright()).toEqual([true, false]);                                           // where the bell came from, and never the side they notice anyway
    await pass(4);
    expect(bright()).toEqual([false, false]);                                          // for as long as the hint's words stand
    await pass(2);
    expect(says()).toMatch(/^Light comes from the left\.$/);
    await pass(9);
    expect(says()).toBe("Light every whole lamp. Drag to look around.");
    expect(id("play-enough")).toBeNull();                                              // what's left may only be out of sight
    await pass(8);
    expect(says()).toBe("Light every whole lamp. Press Done when you’ve finished.");
    expect(id("play-enough")!.textContent).toBe("Done");
    await click("play-enough");
    await act(async () => { vi.advanceTimersByTime(1500); });
    expect(stage()).toBe("feel");
    expect(record().near.endedBy).toBe("finish");
    expect(record().durationS).toBeLessThan(35);                                       // and not 90
  });

  it("goes on when they find another one: Done leaves, and the bell can ring again", async () => {
    const pass = clock();
    await round();
    await act(async () => { fireEvent.click(whole()[0]); });
    await pass(30);
    expect(id("play-enough")).toBeTruthy();
    await click("look-left");
    await act(async () => { fireEvent.click(whole().find((b) => b.getAttribute("tabindex") === "0")!); });
    expect(id("play-enough")).toBeNull();
    await pass(7);
    expect(says()).toMatch(/bell/);
    expect(bright()).toEqual([false, false]);                                          // they know how to turn the table by now
  });

  it("when only the side they notice is left, no bell comes: it says how to look round first, and Done only after that", async () => {
    const pass = clock(), x = (b: HTMLElement) => Number(b.querySelector(".hit")!.getAttribute("cx"));
    await round();
    await pass(2);
    for (const b of whole().filter((b) => x(b) < 0)) await act(async () => { fireEvent.click(b); });
    await pass(7);
    expect([says(), id("play-enough")]).toEqual(["Light every whole lamp. Drag to look around.", null]);
    for (let i = 0; i < 2; i++) await click("look-right");
    expect(bright()).toEqual([false, false]);
    await pass(9);
    expect(id("play-enough")).toBeNull();
    await pass(6);
    expect(id("play-enough")).toBeTruthy();
  });

  it("skips that for whoever has looked at both ends already", async () => {
    const pass = clock();
    await round();
    await act(async () => { fireEvent.click(whole()[0]); });
    for (const way of ["left", "left", "right", "right", "right", "right"]) await click(`look-${way}`);
    await pass(22);
    expect([says(), !!id("play-enough")]).toEqual(["Light every whole lamp. Press Done when you’ve finished.", true]);
  });

  it("has Done from the start in a check, where no help comes at all", async () => {
    const pass = clock();
    await round({ practice: true }, "/play?check");
    await act(async () => { fireEvent.click(whole()[0]); });
    await pass(2.5);
    expect(stage()).toBe("task");
    await pass(40);
    expect([id("play-enough"), !!id("play-done"), ...bright()]).toEqual([null, true, false, false]);
  });

  it("hears and reads what they found first, in every language", async () => {
    for (const { code } of LANGS) {
      await learn(code);
      const p = PLAY[code];
      expect(sentenceOf(p, found(0, 3)), code).toBe(p.oneSide("R", 3));
      expect(resultAloud(p, found(0, 3)), code).toEqual([p.heard("R", 3, 4), p.heard("L", 0, 4)]);
      expect(resultAloud(p, found(2, 0)), code).toEqual([p.heard("L", 2, 4), p.heard("R", 0, 4)]);
      expect(p.oneSide("R", 3)).not.toBe(p.oneSide("L", 3));
    }
    expect(sentenceOf(t, found(0, 3))).toBe("You found 3 on the right. The left is still waiting.");
    expect(sentenceOf(t, found(1, 3))).toBe("You found 1 of 4 on the left and 3 of 4 on the right.");
    expect([sentenceOf(t, found(0, 0)), sentenceOf(t, found(4, 4))]).toEqual([t.none, t.all]);
  });
});

describe("the first screen", () => {
  const open = async (languages: string[]) => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
    history.replaceState(null, "", "/play");
    await act(async () => { render(<SiteProvider learn={learn}><Play /></SiteProvider>); });
  };

  it("offers a browser's own language by its own name, and only the menu to everyone else", async () => {
    await open(["hi-IN", "en"]);
    expect(id("play-tongue")!.textContent).toBe("हिन्दी");
    expect(id("play-tongue")!.lang).toBe("hi");
    vi.useRealTimers();
    await act(async () => { fireEvent.click(id("play-tongue")!); });
    expect(await screen.findByRole("heading", { level: 1, name: PLAY.hi.h.lamps })).toBeTruthy();
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    await open(["en-IN", "hi"]);
    expect(id("play-tongue")).toBeNull();
    expect(document.querySelector("header button[aria-controls]")).toBeTruthy();
  });

  it("still has everything a round needs said before it: ask the therapist, who should ask a doctor, somebody beside them, and which side", async () => {
    await open(["en"]);
    expect(id("play-care")!.textContent).toMatch(/therapist first.*doctor.*fit or a blackout.*sit with you/);
    expect(within(id("play-side")!).getAllByRole("radio")).toHaveLength(2);
    expect(id("play-intro")!.textContent).toContain("Look on both sides of the table.");
    expect(within(id("play-things")!).getAllByRole("radio")).toHaveLength(5);
  });
});

describe("saving", () => {
  it("says what Save does, asks one thing, and has the button right after it", () => {
    render(<SaveCard session={demo[0]} t={t} />);
    const order = [...document.querySelectorAll("#save-goes, #save-name, #save-go, #save-only")].map((e) => e.id);
    expect(order).toEqual(["save-goes", "save-name", "save-go", "save-only"]);
    expect(id("save-go")!.textContent).toBe("Save");
  });
});

describe("after a round", () => {
  const now = new Date(), at = (days: number, h = 9) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, h).toISOString();
  const show = (s: SessionJson, more: Partial<Parameters<typeof Result>[0]> = {}) => {
    sessionStorage.setItem("purna.played", JSON.stringify([s]));
    render(<Result session={s} comfort="fine" step={null} lang="en" calm onAgain={() => {}} table={null} missed={false} onTried={() => {}} onSee={() => {}} {...more} />);
  };
  const fresh = (over: Partial<SessionJson> = {}) => ({ ...found(4, 4), startedAt: at(0), durationS: 52, ...over }) as SessionJson;
  const cards = (n: number, days: number, durationS: number) => Array.from({ length: n }, (_, i) => ({ id: `s_old_${days}_${i}`, startedAt: at(days), durationS }) as never);

  it("counts today's minutes, each round once, and nothing about other days", () => {
    const r = (id: string, days: number, durationS?: number) => ({ id, startedAt: at(days), durationS });
    expect(today([])).toEqual({ minutes: 0, first: true });
    expect(today([r("a", 0, 52), r("a", 0, 52)])).toEqual({ minutes: 1, first: true });
    expect(today([r("a", 0, 80), r("b", 0, 100), r("c", 1, 600), r("d", 0)])).toEqual({ minutes: 3, first: false });
  });

  it("doesn't take yesterday's ten minutes, in a tab that was left open, for today's", () => {
    addActive(400);
    addActive(230);
    expect(readActive()).toBe(630);
    sessionStorage.setItem("purna.activeOn", "2026-01-01");
    expect(readActive()).toBe(0);
    addActive(50);
    expect(readActive()).toBe(50);
  });

  it("lets a first day be one round, and shows how much of today's ten there's been from then on", () => {
    show(fresh());
    expect([id("play-today")!.textContent, id("play-stop")!.textContent]).toEqual(["For a first day, one round is plenty.", "That’s enough for today"]);
    cleanup();
    show(fresh(), { known: "Papa", saved: [...cards(2, 0, 70), ...cards(3, 1, 300)] });
    expect(id("play-today")!.textContent).toBe("3 minutes today. Purna suggests about ten, on most days.");
  });

  it("asks when the next one is once they've had enough, and first of all after ten minutes or when they're tired", async () => {
    show(fresh());
    expect(id("next-one")).toBeNull();
    await click("play-stop");
    expect(document.activeElement!.id).toBe("next-h");
    expect([!!id("play-stop"), !!id("play-again")]).toEqual([false, true]);             // stopping takes nothing away
    cleanup();
    show(fresh(), { comfort: "tired" });
    expect(id("next-one")).toBeTruthy();
    cleanup();
    show(fresh(), { known: "Papa", saved: cards(6, 0, 100) });
    expect([!!id("next-one"), id("break-due")!.textContent]).toEqual([true, t.rest]);
    cleanup();
    show(fresh(), { comfort: "dizzy" });
    expect([id("next-one"), id("play-stop"), id("play-again")]).toEqual([null, null, null]);
  });

  it("puts tomorrow in their own calendar: a file made here, or on Android Google's own form, which gets a time and no name", async () => {
    let made = "";
    URL.createObjectURL = (b) => { const r = new FileReader(); r.onload = () => { made = String(r.result); }; r.readAsText(b as Blob); return "blob:x"; };
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setKey("k".repeat(43));
    show(fresh(), { comfort: "tired", known: "Papa" });
    const times = within(id("next-one")!).getAllByRole("button");
    expect(times).toHaveLength(3);
    await act(async () => { fireEvent.click(times[0]); await Promise.resolve(); });
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10), stamp = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, "0")}${String(next.getDate()).padStart(2, "0")}T100000`;
    vi.useRealTimers();
    await vi.waitFor(() => expect(made).toContain(`DTSTART:${stamp}`));
    expect(made).not.toContain("RRULE");
    expect(made.replace(/\r\n /g, "")).toContain("/play");
    expect(id("next-one")!.textContent).toContain("Your calendar file is ready.");
    expect(readHere().steps).toEqual(["remind"]);
    cleanup();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Linux; Android 10; K) Chrome/153.0.0.0 Mobile");
    show(fresh(), { comfort: "tired", known: "Papa" });
    // Whoever gets something says so before it's pressed.
    expect(id("next-one")!.textContent).toContain("Google Calendar opens, already filled in. Google gets the time, never a name or a result.");
    const link = new URL(within(id("next-one")!).getAllByRole("link")[1].getAttribute("href")!);
    expect(link.origin + link.pathname).toBe("https://calendar.google.com/calendar/render");
    expect([...link.searchParams.keys()].sort()).toEqual(["action", "dates", "details", "text"]);
    expect(link.searchParams.get("dates")).toBe(`${stamp.slice(0, 8)}T160000/${stamp.slice(0, 8)}T161500`);
    expect(link.href).not.toMatch(/Papa|stroke|side/i);
  });

  it("writes one time, near midnight too", () => {
    const at = new Date(2026, 11, 31, 23, 50);
    expect(new URL(googleOnce({ at, url: "https://x.test/play", title: "A round" })).searchParams.get("dates")).toBe("20261231T235000/20270101T000500");
    expect(makeOnce({ at, url: "https://x.test/play", title: "A round", body: "b" })).toMatch(/DTSTART:20261231T235000\r\nDURATION:PT15M\r\nSUMMARY:A round/);
  });
});

describe("the next day", () => {
  it("knows them again: whose page it is and how the week is going, on the way to Start", async () => {
    vi.useRealTimers();
    setKey("k".repeat(43));
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ patient: { name: "Papa" }, sessions: [{ id: "s_1", startedAt: new Date().toISOString(), preset: "easy", leftHits: 4, leftTotal: 4, rightHits: 4, rightTotal: 4, hints: 0 }], notes: [], shares: [], plan: null }), { status: 200 }));
    history.replaceState(null, "", "/play");
    await act(async () => { render(<SiteProvider><Play /></SiteProvider>); });
    const week = await vi.waitFor(() => { const e = id("play-week"); if (!e) throw new Error("not yet"); return e; });
    expect([week.getAttribute("href"), week.textContent]).toEqual(["/family", "Papa’s practiceThe first petal is lit."]);
    expect(week.compareDocumentPosition(id("play-start")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();   // Start doesn't move when it arrives
  });
});

// The warm-up: things to follow (lib/follow, components/purna/follow). What matters most is what it must never do: go the other way,
// come when nobody asked for it, or move on a device that asks for less motion. Then its counts, and what the therapist gets of them.
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { driftDirection } from "../../Assets/Scripts/Core/Drift";
import type { Side } from "../../Assets/Scripts/Core/PurnaTypes";
import { validateSession } from "../src/lib/validate";
import { lanes } from "@/components/purna/follow/lanes";
import FollowStage from "@/components/purna/follow/stage";
import { SiteProvider } from "@/components/site/site";
import { stoppedAtOnce } from "@/lib/change";
import { CROSS_S, FOLLOW_S, Following, followedIn, followSide, GLOWS, glowAt, plannedFollow, planFollow, rememberFollowed, takeFollowed, whereAt, withFollowed, type Followed } from "@/lib/follow";
import { forCheck, keepSettings, readSettings, USUAL, withPlan, type PlaySettings } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { searchTime } from "@/lib/search-time";
import { therapistRows, toCard } from "@/lib/session";
import type { Plan, SessionJson } from "@/lib/types";
import { Play } from "@/pages/Play";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const SEEDS = Array.from({ length: 150 }, (_, i) => i * 7919), SIDES: Side[] = ["L", "R"], demo = demoJson as unknown as SessionJson[];
const t = PLAY.en;

describe("the plan", () => {
  it("only ever goes toward the side that was chosen, all the way across, on every seed", () => {
    for (const seed of SEEDS) for (const side of SIDES) for (const f of planFollow(seed)) {
      const way = side === "L" ? -1 : 1;
      expect(driftDirection(side)).toBe(way);
      const path = Array.from({ length: 100 }, (_, k) => whereAt(f, f.at + (k / 100) * CROSS_S, side, 0.06)!), last = path[99];
      if (!path.every((x, k) => k === 0 || (x - path[k - 1]) * way > 0)) throw new Error(`seed ${seed}, side ${side}, thing ${f.id} went the other way`);
      // In from the side they notice, out on the side they miss, and out of sight at both ends.
      expect(whereAt(f, f.at, side, 0.06)).toBeCloseTo(side === "L" ? 1.06 : -0.06, 9);
      expect(last - (side === "L" ? -0.06 : 1.06)).toBeCloseTo(-way * 0.0112, 3);
      expect(whereAt(f, f.at + CROSS_S, side, 0.06)).toBeNull();
      expect(whereAt(f, f.at - 0.01, side, 0.06)).toBeNull();
    }
  });

  it("has one to follow at a time, a few on the table at once, and takes about two and a half minutes", () => {
    for (const seed of SEEDS) {
      const plan = planFollow(seed), run = new Following(seed, "L");
      expect(plan.filter((f) => f.glows)).toHaveLength(GLOWS);
      expect(plan[0]).toMatchObject({ glows: true });
      expect(run.on(plan[0].at + CROSS_S / 2)).toHaveLength(1);        // the first one crosses alone: that's the lesson
      for (let s = 0; s < FOLLOW_S; s += 0.25) {
        expect(plan.filter((f) => glowAt(f, s) > 0).length).toBeLessThanOrEqual(1);
        expect(run.on(s).length).toBeLessThanOrEqual(5);
      }
      expect(Math.max(...plan.map((f) => f.at)) + CROSS_S).toBeCloseTo(FOLLOW_S, 6);
    }
    expect(FOLLOW_S).toBeGreaterThan(120);
    expect(FOLLOW_S).toBeLessThan(180);
  });

  it("never flashes: a glow comes up over two seconds, on the side they notice, and stays until it has left on the other", () => {
    const f = planFollow(3)[0], at = (s: number) => glowAt(f, f.at + s);
    let from = -1;
    for (let s = 0; s < CROSS_S; s += 0.02) {
      if (from < 0 && at(s) > 0) from = s;
      expect(at(s + 0.02) - at(s)).toBeGreaterThanOrEqual(s + 0.02 < CROSS_S ? 0 : -1);
      expect(at(s + 0.1) - at(s)).toBeLessThan(0.08);
    }
    expect(whereAt(f, f.at + from, "L", 0)).toBeGreaterThan(0.8);
    expect(at(CROSS_S - 0.01)).toBe(1);
    expect(planFollow(3).filter((x) => !x.glows).every((x) => glowAt(x, x.at + 5) === 0)).toBe(true);
  });
});

describe("the lanes", () => {
  it("keep clear of Pause and Stop, and of the edges, on every screen", () => {
    for (const [w, h] of [[320, 568], [390, 844], [844, 390], [667, 375], [820, 1180], [1024, 768], [1440, 900], [2560, 1080]]) for (const large of [false, true]) {
      const [far, , near] = lanes(w, h, large), buttons = w > h && h <= 500 ? 134 : 74;       // on a phone held sideways they stand one under the other
      expect(far.y - far.size / 2, `${w} x ${h}`).toBeGreaterThan(buttons);
      expect(near.y + near.size / 2, `${w} x ${h}`).toBeLessThan(h);
      expect(far.size, `${w} x ${h}`).toBeGreaterThan(48);
    }
  });
});

describe("what's counted", () => {
  const glows = (run: Following) => run.plan.filter((f) => f.glows);
  it("counts those touched, those missed, and presses on one that didn't glow; a second press on the same one is nothing", () => {
    const run = new Following(5, "L"), [a, b, c] = glows(run), plain = run.plan.find((f) => !f.glows)!;
    expect(run.touch(a.at + 0.5, a.id)).toBe("wrong");                 // it's there, and doesn't glow yet
    expect(run.touch(a.at + 4, a.id)).toBe("caught");
    expect(run.touch(a.at + 4.2, a.id)).toBe("nothing");
    expect(run.touch(a.at + 4.3, null)).toBe("nothing");
    expect(run.touch(a.at + 8, null)).toBe("wrong");                   // a key, long after
    expect(run.touch(plain.at + 1, plain.id)).toBe("wrong");
    expect(run.touch(b.at + 5, null)).toBe("caught");                  // a key stands for the one that glows
    expect(run.result(c.at + CROSS_S)).toMatchObject({ flickers: 3, hits: 2, misses: 3 });
  });

  it("leaves out one that was still on its way when they stopped", () => {
    const run = new Following(5, "R"), [a, b] = glows(run);
    expect(run.result(a.at + 5)).toMatchObject({ flickers: 0, hits: 0, misses: 0, s: 6 });
    run.touch(a.at + 5, a.id);
    expect(run.result(b.at + 5, "tired")).toMatchObject({ flickers: 1, hits: 1, misses: 0, felt: "tired" });
    expect(run.missedLately(b.at + CROSS_S)).toBe(1);
    const all = run.result(FOLLOW_S + 3);
    expect(all).toMatchObject({ flickers: GLOWS, hits: 1, s: Math.round(FOLLOW_S) });
  });
});

describe("when it comes", () => {
  const plan = (more: object): Plan => ({ preset: "easy", hintDelayS: 6, setAt: "2026-12-20T10:00:00.000Z", ...more }) as Plan;
  beforeEach(() => localStorage.clear());

  it("is off, and then only for the side it was switched on for", () => {
    expect(USUAL.follow).toBe("off");
    expect(followSide(USUAL)).toBeNull();
    for (const side of SIDES) {
      expect(followSide({ ...USUAL, side, follow: side })).toBe(side);
      expect(followSide({ ...USUAL, side, follow: side === "L" ? "R" : "L" })).toBeNull();      // the round's side was changed since
      expect(followSide({ ...USUAL, side, follow: "off" })).toBeNull();
    }
    expect(followSide({ ...USUAL, follow: "L", neglect: "mild" })).toBeNull();
    expect(followSide(forCheck({ ...USUAL, follow: "L" }))).toBeNull();
    localStorage.setItem("purna.settings", JSON.stringify({ follow: "left", side: "L" }));     // something else wrote there
    expect(readSettings().follow).toBe("off");
  });

  it("follows a therapist's choice only with a side they named, and not one from before it made them dizzy", () => {
    const own: PlaySettings = { ...USUAL, follow: "L" };
    expect(followSide(withPlan(own, plan({ side: "L" })))).toBe("L");                          // it says nothing: as this device is set
    expect(followSide(withPlan(own, plan({ side: "R" })))).toBeNull();                         // a round for the other side
    expect(followSide(withPlan(USUAL, plan({ side: "R", follow: true })))).toBe("R");
    expect(followSide(withPlan(USUAL, plan({ follow: true })))).toBeNull();
    expect(followSide(withPlan(own, plan({ side: "L", follow: false })))).toBeNull();
    expect(followSide(withPlan(USUAL, plan({ side: "L", preset: "challenge" })))).toBeNull();  // a level isn't a switch
    const r: Followed = { flickers: 3, hits: 1, misses: 0, s: 40, at: "2026-12-21T10:00:00.000Z" };
    rememberFollowed({ ...r, felt: "dizzy" });
    expect(plannedFollow(plan({ side: "L", follow: true }), "off")).toBe("off");
    expect(plannedFollow(plan({ side: "L", follow: true, setAt: "2026-12-22T10:00:00.000Z" }), "off")).toBe("L");
    rememberFollowed({ ...r, felt: "fine" });                                                  // it was a slip of the finger
    expect(plannedFollow(plan({ side: "L", follow: true }), "off")).toBe("L");
  });
});

describe("the round's record", () => {
  const s = { ...demo[0], durationS: 47, startedAt: "2026-12-24T10:05:00.000Z", settings: { ...demo[0].settings, bisect: false }, far: null, near: { ...demo[0].near, endedBy: "finish" } } as SessionJson;
  const r: Followed = { flickers: 14, hits: 9, misses: 2, s: 155, felt: "fine", at: "2026-12-24T10:04:30.000Z" };

  it("takes it along, the server takes the record, and the therapist reads how many were touched and how many were missed", () => {
    const with_ = withFollowed(s, r);
    expect(with_).toMatchObject({ durationS: 202, settings: { drift: true }, drift: r });
    expect(validateSession(JSON.parse(JSON.stringify(with_)))).toMatchObject({ drift: { flickers: 14, hits: 9, misses: 2, s: 155, felt: "fine" } });
    expect(Object.fromEntries(therapistRows(with_))["Following, before the search"]).toBe("Touched 9 of 14 that glowed, missed 5; pressed 2 that didn't glow; 2 min 35 s; felt fine");
    expect(searchTime(with_).ended).toBeCloseTo(Math.max(47, searchTime(s).moments.at(-1)?.t ?? 0), 5);      // the search is as long as it was
    expect(withFollowed(s, null)).toBe(s);
  });

  it("never makes a round that was stopped at once look like a long search, stays out of a check, and out of another day's minutes", () => {
    const short = { ...s, durationS: 6, near: { ...s.near, leftHits: 0, rightHits: 1 } } as SessionJson;
    expect(stoppedAtOnce(toCard(withFollowed(short, r)))).toBe(true);
    expect(withFollowed({ ...s, settings: { ...s.settings, check: "A" } } as SessionJson, r).drift).toBeNull();
    const later = withFollowed({ ...s, startedAt: "2026-12-26T10:00:00.000Z" }, { ...r, felt: "dizzy" });
    expect(later.durationS).toBe(47);
    expect(followedIn(later)).toBe(0);
    expect(Object.fromEntries(therapistRows(later))["Following, before the search"]).toMatch(/felt dizzy; on .+, with no round after it$/);
  });

  it("goes along once", () => {
    localStorage.clear();
    rememberFollowed(r);
    expect(takeFollowed()).toEqual(r);
    expect(takeFollowed()).toBeNull();
  });
});

describe("on /play", () => {
  let frame: FrameRequestCallback = () => {}, ms = 1000;
  const click = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });
  const stage = () => document.querySelector("[data-stage]")?.getAttribute("data-stage"), table = () => document.getElementById("follow-table")!, says = () => document.getElementById("follow-says")!.textContent;
  const pass = (s: number) => act(async () => { for (let k = 0; k < s * 20; k++) { ms += 50; frame(ms); } });
  /** Where each thing is across the screen (px), by its number, and which one glows. */
  const things = () => new Map([...document.querySelectorAll<HTMLElement>(".fl-thing")].map((el) => [el.dataset.id!, { x: Number(/translate3d\((-?[\d.]+)px/.exec(el.style.transform)![1]), glow: Number(el.style.getPropertyValue("--glow") || 0), el }]));
  const open = async (patch: Partial<PlaySettings>) => {
    keepSettings({ ...USUAL, practice: false, ...patch });
    render(<SiteProvider><Play /></SiteProvider>);
    await click("play-start");
    await act(async () => { await vi.dynamicImportSettled(); });
  };
  const record = () => (JSON.parse(sessionStorage.getItem("purna.played")!) as SessionJson[])[0];
  const key = (k: string) => act(async () => { fireEvent.keyDown(table(), { key: k }); });

  beforeEach(() => {
    sessionStorage.clear(); localStorage.clear(); setReducedMotion(false); ms = 1000;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
    vi.stubGlobal("cancelAnimationFrame", () => { frame = () => {}; });
    vi.spyOn(performance, "now").mockImplementation(() => ms);
    // jsdom has no event for a finger: a mouse's has the same place on the screen.
    if (!("PointerEvent" in window)) vi.stubGlobal("PointerEvent", class extends MouseEvent {});
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); setReducedMotion(false); });

  it("doesn't come unless it was switched on, nor on a device that asks for less motion, nor before a check", async () => {
    await open({});
    expect(stage()).toBe("task");
    cleanup();
    await open({ side: "R", follow: "L" });
    expect(stage()).toBe("task");
    cleanup();
    setReducedMotion(true);
    await open({ follow: "L" });
    expect(stage()).toBe("task");
    cleanup();
    setReducedMotion(false);
    history.replaceState(null, "", "/play?check");
    await open({ follow: "L" });
    history.replaceState(null, "", "/play");
    expect(stage()).toBe("practice");
  });

  it.each(SIDES)("moves everything toward the side that was chosen (%s), frame after frame, and never back", async (side) => {
    await open({ side, follow: side });
    expect(stage()).toBe("follow");
    expect(says()).toBe("First, a warm-up. Follow the one that glows, and touch it.");
    const way = side === "L" ? -1 : 1, seen = new Set<string>();
    let before = things();
    for (let k = 0; k < 120; k++) {
      await pass(0.25);
      const now = things();
      for (const [id, { x }] of now) { seen.add(id); const was = before.get(id); if (was) expect(Math.sign(x - was.x)).toBe(way); else expect(way * (500 - x)).toBeGreaterThan(450); }
      before = now;
    }
    expect(seen.size).toBeGreaterThan(6);
  });

  it("is touched with a finger near it or with a key, stops for a pause, and asks how it felt before the search", async () => {
    await open({ follow: "L", theme: "cups" });
    await pass(4);
    const [first] = [...things().values()];
    expect(first.glow).toBeGreaterThan(0.5);
    await act(async () => { fireEvent.pointerDown(table(), { clientX: 30, clientY: 30, button: 0 }); });
    expect(table().dataset.touchedCount).toBe("0");                    // the bare table: nothing at all
    const y = Number(/px, (-?[\d.]+)px/.exec(first.el.style.transform)![1]);
    await act(async () => { fireEvent.pointerDown(table(), { clientX: first.x + 45, clientY: y - 30, button: 0 }); });
    expect(table().dataset.touchedCount).toBe("1");
    expect(says()).toBe(t.follow.go);
    await key("p");
    const held = [...things().values()].map((x) => x.x);
    await pass(3);
    expect([...things().values()].map((x) => x.x)).toEqual(held);
    await click("follow-on");
    await pass(12);                                                    // the second one glows by now, whether another came in before it or not
    expect(says()).toBe("");
    await key("Enter");
    expect(table().dataset.touchedCount).toBe("2");
    await click("follow-stop");
    expect(document.getElementById("feel-h")!.textContent).toBe(t.feelH);
    await click("comfort-fine");
    expect(document.querySelector("main h2")!.textContent).toBe("Find the whole cups.");
    await click("follow-next");
    expect(stage()).toBe("task");

    // The round takes it along. The next one in the same sitting starts straight away, and has none.
    await click("play-pause");
    await click("play-finish");
    await act(async () => { vi.advanceTimersByTime(1500); });
    await click("comfort-fine");
    expect(record()).toMatchObject({ settings: { drift: true, side: "L" }, drift: { flickers: 2, hits: 2, misses: 0, felt: "fine" } });
    await click("play-again");
    expect(stage()).toBe("task");
  });

  it("lets Pause and Stop stand when its pictures come only after them, as on a slow line", async () => {
    for (const [pressed, stays] of [["follow-pause", "follow-paused"], ["follow-stop", "feel-h"]]) {
      let come = () => {};
      const there = new Promise<void>((ok) => { come = ok; });
      vi.stubGlobal("Image", class { src = ""; decode() { return there; } });
      render(<FollowStage side="L" theme="lamps" large={false} dwell={false} lang="en" drawn={false} play={() => {}} say={() => {}} hush={() => {}} onEnd={() => {}} onGo={() => {}} onLeave={() => {}} />);
      await click(pressed);
      await act(async () => { come(); await there; });
      expect(document.getElementById(stays), pressed).toBeTruthy();
      cleanup();
    }
  });

  it("says the rule again after two went by, and ends by itself", async () => {
    await open({ follow: "R", side: "R" });
    await pass(12);
    expect(says()).toBe("First, a warm-up. Follow the one that glows, and touch it.");
    await pass(14);
    expect(says()).toBe("Follow the one that glows, and touch it.");
    await pass(FOLLOW_S - 25);
    expect(document.getElementById("feel-h")).toBeTruthy();
    await click("comfort-tired");
    await click("follow-next");                                        // enough for today
    expect(stage()).toBe("intro");
    await click("play-start");
    expect(stage()).toBe("task");                                      // it was done in this sitting
  });

  it("switches itself off when it made them dizzy, unless that was a slip, and the therapist hears of it with the next round", async () => {
    await open({ follow: "L" });
    await pass(5);
    await click("follow-stop");
    await click("comfort-dizzy");
    expect(document.getElementById("dizzy-advice")!.textContent).toBe(t.dizzyB);
    expect(document.getElementById("follow-off")!.textContent).toBe(t.follow.off);
    expect(document.getElementById("follow-more")).toBeNull();         // no way on to the search
    expect(readSettings().follow).toBe("off");
    await click("feel-slip");
    await click("comfort-fine");
    expect(readSettings().follow).toBe("L");
    cleanup();
    localStorage.clear();
    await open({ follow: "L" });
    await click("follow-stop");
    await click("comfort-dizzy");
    cleanup();
    await open({ ...readSettings() });
    expect(stage()).toBe("task");
    await click("play-pause");
    await click("play-finish");
    await act(async () => { vi.advanceTimersByTime(1500); });
    await click("comfort-fine");
    expect(record()).toMatchObject({ comfort: "fine", drift: { felt: "dizzy" } });
  });
});

describe("switching it on", () => {
  const sheet = async () => { render(<SiteProvider><Play /></SiteProvider>); await act(async () => { fireEvent.click(document.getElementById("play-settings")!); }); return document.getElementById("opt-follow")!; };
  const pick = (value: string, name = "play-follow") => act(async () => { fireEvent.click(document.querySelector(`input[name="${name}"][value="${value}"]`)!); });
  const on = () => document.querySelector<HTMLInputElement>('input[name="play-follow"]:checked')!.value;
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); setReducedMotion(false); vi.stubGlobal("requestAnimationFrame", () => 0); });
  afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });

  it("says to ask the therapist and what the wrong side may do, and takes a side to switch on; another side later switches it off", async () => {
    const box = await sheet();
    expect(on()).toBe("off");
    expect(box.textContent).toContain("Ask the therapist first, and ask which side.");
    expect(box.textContent).toContain("Following things the wrong way may make neglect worse.");
    expect(box.textContent).toContain("Nobody knows yet whether it helps.");
    await pick("R");
    expect(readSettings()).toMatchObject({ follow: "R", side: "R" });
    expect(box.textContent).toContain("Everything floats to the right.");
    expect(box.textContent).toContain("A laptop or a tablet is better than a phone");
    await pick("L", "play-side");
    expect(on()).toBe("off");
    expect(followSide(readSettings())).toBeNull();
  });

  it("isn't offered where less motion is asked for, and says why", async () => {
    setReducedMotion(true);
    const box = await sheet();
    expect(box.querySelectorAll("input")).toHaveLength(0);
    expect(box.textContent).toContain("This device asks for less motion");
  });
});

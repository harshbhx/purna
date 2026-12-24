// "Turn with your head" on /play, with a stand-in for the camera and the face tracker (lib/follow-head.ts): the page's part.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { NoCamera, type Trouble } from "@/lib/follow-head";
import type { Face } from "@/lib/look";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { playedOnWords, readPlayed } from "@/lib/session";
import { Play } from "@/pages/Play";

const cam = vi.hoisted(() => ({ face: null as Face | null, light: 0.5, opened: 0, stopped: 0, refuse: null as Trouble | null, gone: () => {} }));
vi.mock("facefilter/dist/jeelizFaceFilter.moduleES6.js", () => ({ default: {} }));
vi.mock("@/lib/follow-head", async (actual) => ({
  ...(await actual<typeof import("@/lib/follow-head")>()),
  followHead: async (off: AbortSignal, onGone: () => void) => {
    if (cam.refuse) throw new NoCamera(cam.refuse);
    cam.opened += 1;
    cam.gone = onGone;
    off.addEventListener("abort", () => { cam.stopped += 1; });
    return { read: () => cam.face, light: () => cam.light, rest: () => {}, stop: () => {} };
  },
}));
// The live table needs WebGL, which jsdom doesn't have: a plain box stands in for it.
vi.mock("@/components/purna/table/search-on-table", async (actual) => ({
  ...(await actual<typeof import("@/components/purna/table/search-on-table")>()),
  canDraw: () => true, LiveTable: () => null,
}));

const face = (yaw: number, sure = 1): Face => ({ sure, yaw, left: 0, up: 0, size: 0.17 });
const state = () => document.getElementById("play-head")?.dataset.state;
const yaw = () => Number(document.getElementById("play-table")!.dataset.yaw);
const says = () => document.getElementById("play-says")?.textContent;
const click = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });
/** Lets the page run for a while, with the head held this way. */
const hold = (f: Face | null, ms: number) => act(async () => { cam.face = f; await vi.advanceTimersByTimeAsync(ms); });

function camera(kinds: string[]) {
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: async () => ({}), enumerateDevices: async () => kinds.map((kind) => ({ kind })) } });
}
async function open() {
  keepSettings({ ...USUAL, practice: false });
  render(<SiteProvider><Play /></SiteProvider>);
  await act(async () => { await vi.advanceTimersByTimeAsync(20); });
}

describe("turning the view with the head", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    Object.assign(cam, { face: null, light: 0.5, opened: 0, stopped: 0, refuse: null });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    camera(["audioinput", "videoinput"]);
  });
  afterEach(() => { vi.useRealTimers(); Reflect.deleteProperty(navigator, "mediaDevices"); });

  it("isn't offered where there's no camera", async () => {
    camera(["audioinput"]);
    await open();
    expect(document.getElementById("play-start")).toBeTruthy();
    expect(document.getElementById("head-on")).toBeNull();
  });

  it("asks for nothing until it's switched on, says what it does, then follows the head already on the start screen", async () => {
    await open();
    const on = screen.getByRole("switch", { name: "Turn with your head" }) as HTMLInputElement;
    expect(on.checked).toBe(false);
    expect(document.getElementById("head-says")!.textContent).toMatch(/the picture never leaves this device/);
    expect(cam.opened).toBe(0);
    await click("head-on");
    await hold(face(3), 300);
    expect(state()).toBe("finding");
    expect(cam.opened).toBe(1);
    await hold(face(3), 900);
    expect(state()).toBe("on");
    expect(yaw()).toBe(0);
    await hold(face(3 + 20), 1200);
    expect(yaw()).toBeGreaterThan(14);
    await hold(face(3 - 20), 1500);
    expect(yaw()).toBeLessThan(-14);
    await click("head-on");
    expect(cam.stopped).toBe(1);
    expect(state()).toBe("off");
  });

  it("turns the view through a round, says when it can't see them, and marks the round for the therapist", async () => {
    await open();
    await click("head-on");
    await hold(face(0), 1200);
    await click("play-start");
    expect(says()).toBe("Light every whole lamp. Turn your head to look around.");
    await hold(face(20), 1500);
    expect(yaw()).toBeGreaterThan(14);
    await hold(face(0), 8000);
    expect(yaw()).toBe(0);
    await hold(face(0, 0), 2000);
    expect(says()).toMatch(/^No face in view/);
    const before = yaw();
    await click("look-left");                                       // by hand works meanwhile, and stays when the face is back
    expect(yaw()).toBeGreaterThan(before);
    await hold(face(0), 400);
    expect(says()).not.toMatch(/No face/);
    expect(yaw()).toBeGreaterThan(before);
    expect(cam.stopped).toBe(0);
    await click("play-pause");
    expect(screen.getByRole("switch", { name: "Turn with your head" })).toBeTruthy();
    await click("play-finish");
    await hold(null, 1500);
    expect(document.querySelector("[data-stage]")!.getAttribute("data-stage")).toBe("feel");
    expect(cam.stopped).toBe(1);                                    // the camera goes off with the round
    const [s] = readPlayed();
    expect(s.lensVersion).toMatch(/-web-head$/);
    expect(s.head.maxLeftDeg).toBeGreaterThan(14);
    expect(playedOnWords(s)).toMatch(/followed their head/);
  });

  it.each<[Trouble, RegExp]>([["denied", /blocked for this page/], ["asked", /press Allow/], ["missing", /no camera/], ["busy", /Another app/], ["inside", /in Chrome or Safari/], ["failed", /didn’t start/]])("says what's wrong when the camera is %s, and switches itself off", async (why, words) => {
    cam.refuse = why;
    await open();
    await click("head-on");
    await hold(null, 50);
    expect(state()).toBe(why);
    expect(document.getElementById("head-says")!.textContent).toMatch(words);
    expect((document.getElementById("head-on") as HTMLInputElement).checked).toBe(false);
  });

  it("says so when nobody is in front of the camera, or when it can't see them in this light", async () => {
    await open();
    await click("head-on");
    await hold(face(0, 0.1), 5500);
    expect(state()).toBe("lost");
    cam.light = 0.05;
    await hold(face(0, 0.1), 1500);
    expect(state()).toBe("dark");
    expect(document.getElementById("head-says")!.textContent).toMatch(/in this light.*use the arrows/);
    await hold(face(0), 1000);                                      // found after all, in the dark
    expect(state()).toBe("on");
  });

  it("opens a camera that stops by itself again, says why when it can't, and doesn't go on for ever", async () => {
    await open();
    await click("head-on");
    await hold(face(0), 1200);
    await act(async () => { cam.gone(); });                         // iOS stops it when Start adds to the history; a call does it too
    await hold(face(0), 1200);
    expect([cam.opened, state()]).toEqual([2, "on"]);
    cam.refuse = "missing";
    await act(async () => { cam.gone(); });                         // unplugged
    await hold(null, 20);
    expect(state()).toBe("missing");
    expect((document.getElementById("head-on") as HTMLInputElement).checked).toBe(false);
    cam.refuse = null;
    await click("head-on");
    for (let i = 0; i < 6; i++) { await hold(null, 100); await act(async () => { cam.gone(); }); }
    await hold(null, 100);
    expect(state()).toBe("failed");
    expect(cam.opened).toBeLessThan(8);
  });

  it("doesn't tell them to turn their head when the camera won't start for a round, and the words make room again", async () => {
    await open();
    await click("head-on");
    await hold(face(0), 1200);
    await click("play-start");
    await click("play-pause");
    await click("play-finish");
    await hold(face(0, 0), 1500);
    await click("comfort-fine");
    cam.refuse = "busy";
    await click("play-again");
    await hold(null, 100);
    expect(says()).toMatch(/^Another app is using the camera/);
    await hold(null, 8500);
    expect(says()).not.toMatch(/Another app/);
    await click("look-left");
    expect(yaw()).toBeGreaterThan(0);                               // the round goes on by hand
  });

  it("begins a round with what there is to do, when the first screen has already said that the camera is blocked", async () => {
    cam.refuse = "denied";
    await open();
    await click("head-on");
    await hold(null, 50);
    expect(state()).toBe("denied");
    await click("play-start");
    await hold(null, 50);
    expect(says()).toBe("Light every whole lamp. Drag to look around.");
  });

  it("starts the camera again for the next round, and says so when it finds nobody", async () => {
    await open();
    await click("head-on");
    await hold(face(0), 1200);
    await click("play-start");
    await click("play-pause");
    await click("play-finish");
    await hold(face(0, 0), 1500);
    await click("comfort-fine");
    expect(cam.stopped).toBe(1);
    await click("play-again");
    await hold(face(0, 0), 100);
    expect(cam.opened).toBe(2);
    expect(says()).toBe("Light every whole lamp. Turn your head to look around.");
    await hold(face(0, 0), 5500);
    expect(says()).toMatch(/^No face in view/);
  });

  it("turns the camera off while the page is out of sight, and on again after", async () => {
    await open();
    await click("head-on");
    await hold(face(0), 1200);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    expect(cam.stopped).toBe(1);
    hidden.mockReturnValue(false);
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); await vi.advanceTimersByTimeAsync(20); });
    expect(cam.opened).toBe(2);
    hidden.mockRestore();
  });
});

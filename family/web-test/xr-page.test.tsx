// /xr's page around a sitting in the headset: what it offers for what the browser can open, how it deals each table and keeps
// each round while the headset runs, and what it shows when the headset comes off. The sitting itself runs in an emulated
// headset in e2e/xr.spec.ts.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import type { XrOptions } from "@/components/purna/xr";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { LANGS, type Lang } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { spokenLines } from "@/lib/spoken";
import { toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { heldInHand, mayBeHeld, modelName, onPhone, xrSupport } from "@/lib/xr-support";
import { XR } from "@/lib/xr-text";
import { Xr } from "@/pages/Xr";
import type { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";

// The headset view itself needs a GPU: here it's a stand-in that remembers what the page gave it, for the tests to call.
const headset = vi.hoisted(() => ({ given: null as null | XrOptions, fail: null as null | string, failAs: "Error", pressed: [] as string[], held: false }));
vi.mock("@/components/purna/xr", () => ({
  fetchModels: () => Promise.resolve(),
  startXr: (o: XrOptions) => {
    if (headset.fail) return Promise.reject(Object.assign(new Error(headset.fail), { name: headset.failAs }));
    headset.given = o;
    return Promise.resolve({ end: () => o.onEnd({ rounds: 0, cut: false }), press: (id: string) => headset.pressed.push(id), held: headset.held });
  },
}));

// The table behind the words needs one too: its stand-in notes whether the words were on the page when it arrived.
const behind = vi.hoisted(() => ({ words: null as null | boolean }));
vi.mock("@/components/purna/table/search-on-table", async (actual) => ({
  ...(await actual<typeof import("@/components/purna/table/search-on-table")>()),
  canDraw: () => true,
  LiveTable: function Stand() { useLayoutEffect(() => { behind.words ??= wordsShown(); }, []); return null; },
}));
const wordsShown = () => !!document.querySelector("h1")?.textContent;

function fakeXr(modes: string[]) {
  Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: (m: string) => Promise.resolve(modes.includes(m)) } });
}
async function open(lang: Lang = "en") {
  const text = (await loadText(lang)).text;
  render(<SiteProvider first={{ lang, text }}><Xr /></SiteProvider>);
}
const start = () => screen.findByRole("button", { name: "Start in the headset" });
/** Opens the page and puts the headset on. */
async function enter(modes = ["immersive-ar"]) {
  fakeXr(modes);
  await open();
  fireEvent.click(await start());
  await waitFor(() => expect(headset.given).toBeTruthy());
  return headset.given!;
}
/** Plays a round the way the headset does, finding `n` whole ones, and hands it to the page. */
function play(o: XrOptions, n: number, from: number): { e: PurnaEngine; kept: SessionJson } {
  let out!: { e: PurnaEngine; kept: SessionJson };
  act(() => {
    const e = o.deal(false);
    e.start(from);
    e.items("near").filter((i) => i.kind === "whole").slice(0, n).forEach((i, k) => e.pinch(from + 1 + k, i.id, 0, "R"));
    e.finish(from + 20);
    out = { e, kept: o.keep(e, new Date(2026, 11, 23, 10, 0, from).toISOString(), from + 20) };
  });
  return out;
}
const played = () => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]") as SessionJson[];
/** What the page says about a round. The table is dealt by chance, so now and then the few that were found all lay on one side. */
const says = (n: SessionJson["near"]) => n.leftHits && n.rightHits ? `You found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`
  : `You found ${n.leftHits || n.rightHits} on the ${n.leftHits ? "left. The right" : "right. The left"} is still waiting.`;

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); headset.given = null; headset.fail = null; headset.failAs = "Error"; headset.pressed = []; headset.held = false; behind.words = null; });
afterEach(() => { delete (navigator as { xr?: unknown }).xr; vi.unstubAllGlobals(); });

describe("xrSupport", () => {
  it("lets the headset read every step aloud, with a recording for each, unless someone switched that off", async () => {
    const o = await enter(), w = o.words(false), said = spokenLines("en");
    expect(o.lang).toBe("en");
    expect(o.set().aloud).toBe(true);
    const { kept } = play(o, 3, 0);
    for (const line of [w.place, w.placeHow, w.placePull, w.placeOutline, w.placeOutlinePull, w.placeHold, w.placeRaise, w.startHold, w.startRaise, w.choose, w.theirs, w.whole, w.broken, w.rise, w.riseB, ...(["pinch", "trigger", "look"] as const).map((by) => w.tryIt(by)), ...Object.values(w.find), ...(["pinch", "trigger", "look"] as const).flatMap((by) => [w.how("lamps", by), w.how("cups", by)]), w.feel, w.good, w.tired, w.dizzy, w.stop, w.stopB, w.thanks, w.rest, ...w.resultAloud(kept)]) expect(said, line).toContain(line);
  });

  it("stays quiet in there when reading aloud is switched off", async () => {
    keepSettings({ ...USUAL, aloud: false });
    expect((await enter()).set().aloud).toBe(false);
  });

  it("is nothing without WebXR, and follows isSessionSupported with it", async () => {
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
    fakeXr(["immersive-vr"]);
    expect(await xrSupport()).toEqual({ ar: false, vr: true });
    Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: () => Promise.reject(new Error("blocked")) } });
    expect(await xrSupport()).toEqual({ ar: false, vr: false });
  });
  it("doesn't believe Safari about someone's own room: visionOS 26 said yes and had none", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15");
    fakeXr(["immersive-ar", "immersive-vr"]);
    expect(await xrSupport()).toEqual({ ar: false, vr: true });
    vi.restoreAllMocks();
  });
});

describe("an Android phone, held up to the table", () => {
  const UA = {
    phone: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
    quest: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/138.0.0.0 VR Safari/537.36",
    questMobile: "Mozilla/5.0 (Linux; Android 14; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/138.0.0.0 Mobile VR Safari/537.36",
    laptop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  };
  afterEach(() => vi.restoreAllMocks());
  it("is told apart from a headset and a laptop", () => {
    expect([UA.phone, UA.quest, UA.questMobile, UA.laptop].map(onPhone)).toEqual([true, false, false, false]);
  });
  it("is what the open session says it is: a headset can call the page over its picture a screen too", () => {
    const s = (type?: XRDOMOverlayType, interactionMode?: XRInteractionMode) => heldInHand({ domOverlayState: type && { type }, interactionMode });
    expect([s("screen", "screen-space"), s("screen"), s("screen", "world-space"), s("floating", "world-space"), s(undefined, "screen-space")]).toEqual([true, true, false, false, false]);
    expect([UA.phone, UA.phone.replace("Mobile ", ""), UA.quest, UA.questMobile, UA.laptop].map(mayBeHeld)).toEqual([true, true, false, false, false]);
  });
  it("isn't one that says it's worn on the head, though it runs a phone's browser", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.phone);
    Object.defineProperty(navigator, "userAgentData", { configurable: true, value: { getHighEntropyValues: async () => ({ model: "SM-I610", platform: "Android", platformVersion: "14", formFactors: ["XR"] }) } });
    try {
      fakeXr(["immersive-ar", "immersive-vr"]);
      await open();
      expect(await screen.findByRole("button", { name: "Start in the headset" })).toBeTruthy();
      expect(await modelName()).toBe("SM-I610, Android, 14, XR");
    } finally { delete (navigator as { userAgentData?: unknown }).userAgentData; }
  });
  it("without a camera that can do it, is offered this screen, and a cardboard viewer only as a link", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.phone);
    fakeXr(["immersive-vr"]);
    await open();
    expect((await screen.findByRole("link", { name: "Play on this screen" })).getAttribute("href")).toBe("/play");
    expect(document.getElementById("xr-start")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Start in a cardboard viewer" }));
    await waitFor(() => expect(headset.given?.mode).toBe("immersive-vr"));
    expect(headset.given!.words(false).how("lamps", "pinch")).toMatch(/pinch/i);
  });
  it("opens the camera, says tap and never pinch, and leaves out looking and holding still", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.phone);
    localStorage.setItem("purna.settings", JSON.stringify({ dwell: true }));
    fakeXr(["immersive-ar"]);
    await open();
    const begin = await screen.findByRole("button", { name: "Start with the camera" });
    expect(document.getElementById("xr-setup")!.textContent).not.toMatch(/pinch|headset/i);
    headset.held = true;
    fireEvent.click(begin);
    await waitFor(() => expect(headset.given).toBeTruthy());
    const words = headset.given!.words(true);
    expect(words.placeHow).toBe("Point the phone at it, then tap.");
    expect(words.how("lamps", "pinch")).toBe("Tap each one. Leave the broken ones.");
    expect(words.tryIt("pinch")).toBe("Try it. Tap the whole one.");
    const o = headset.given!;
    play(o, 2, 0);
    act(() => { o.felt("fine"); o.onEnd({ rounds: 1, cut: false }); });
    await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
    expect(document.getElementById("xr-rise")).toBeNull();                 // nothing was on their head
  });
});

describe("the /xr page, before a sitting", () => {
  it("with a headset, has the flat page beside Start, for a computer's screen or a headset that won't", async () => {
    fakeXr(["immersive-vr"]);
    await open();
    await screen.findByRole("button", { name: "Start in the headset" });
    expect(screen.getByRole("link", { name: "Play on this screen" }).getAttribute("href")).toBe("/play");
  });
  it("tells the headset who has never played: they go straight on to trying it. Not before a check, nor once they have", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    fireEvent.click(await screen.findByRole("button", { name: "Start in the headset" }));
    await waitFor(() => expect(headset.given).toBeTruthy());
    expect(headset.given!.set()).toMatchObject({ learn: true, first: true });
    act(() => headset.given!.change({ learned: true }));
    expect(headset.given!.set()).toMatchObject({ learn: false, first: false });
  });
  it("without a headset, says where to open it and offers the round on this screen", async () => {
    await open();
    expect(await screen.findByRole("heading", { level: 1, name: "Purna for headsets" })).toBeTruthy();
    expect(screen.getByText(/Open this page in your headset’s own browser: purna\.byharsh\.cv\/xr/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Play on this screen" }).getAttribute("href")).toBe("/play");
    expect(screen.getByRole("link", { name: "Which headsets, and when?" }).getAttribute("href")).toBe("/devices");
    expect(screen.queryByRole("button", { name: "Start in the headset" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
    expect(document.getElementById("xr-honest")!.textContent).toContain("waiting for its first test on a real one");
    expect(document.getElementById("xr-care")!.textContent).toMatch(/^Nobody with neglect should wear a headset with Purna yet\. .*have someone sit with you\./);
  });

  // Drawing the table can keep a slow device busy for seconds: the words must be there by then.
  it("puts the words on the page before the table", async () => {
    behind.words = null;
    fakeXr(["immersive-ar"]);
    await open();
    await waitFor(() => expect(behind.words).not.toBeNull());
    expect(behind.words).toBe(true);
  });

  it("shows what a headset shows, instead of the table, where there's none", async () => {
    behind.words = null;
    fakeXr([]);
    await open();
    await screen.findByRole("heading", { level: 1, name: "Purna for headsets" });
    expect(document.querySelector('img[src="/media/devices/own-wide.webp"]')).toBeTruthy();
    expect(behind.words).toBeNull();
  });

  it("doesn't wait long for a browser that's slow to answer, and still offers Start when it says yes", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      let answer = (_: boolean) => {};
      const slow = new Promise<boolean>((done) => { answer = done; });
      Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: () => slow } });
      await open();
      expect(wordsShown()).toBe(false);
      expect(screen.queryByRole("button", { name: "Start in the headset" })).toBeNull();
      expect(behind.words).toBeNull();
      await act(async () => { await vi.advanceTimersByTimeAsync(1600); });
      expect(wordsShown()).toBe(true);
      expect(screen.getByRole("heading", { level: 1, name: "Purna for headsets" })).toBeTruthy();
      await act(async () => { answer(true); await slow; });
      expect(screen.getByRole("button", { name: "Start in the headset" })).toBeTruthy();
      expect(document.querySelector('img[src="/media/devices/own-wide.webp"]')).toBeNull();
    } finally { vi.useRealTimers(); }
  });

  it("starts in your own room, and offers a virtual one when both work", async () => {
    fakeXr(["immersive-ar", "immersive-vr"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const own = (await screen.findByRole("radio", { name: "Your own room" })) as HTMLInputElement;
    expect(own.checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "A virtual room" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given?.mode).toBe("immersive-vr"));
  });

  it("goes straight to the virtual room on a headset without passthrough, with nothing to choose", async () => {
    fakeXr(["immersive-vr"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    await screen.findByRole("radio", { name: "Clay lamps" });
    expect(screen.queryByRole("radio", { name: "Your own room" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given?.mode).toBe("immersive-vr"));
  });

  // Chrome answers a press on Block as if the headset couldn't do it at all, and doesn't ask a second time.
  it("says where to allow it again when somebody pressed Block, and only where the browser had said that it can", async () => {
    fakeXr(["immersive-ar"]);
    headset.fail = "The specified session configuration is not supported.";
    headset.failAs = "NotSupportedError";
    await open();
    fireEvent.click(await start());
    await waitFor(() => expect(document.getElementById("xr-note")?.textContent).toContain("If somebody pressed Block, allow this page in the browser’s settings"));
    expect(document.getElementById("xr-note")!.textContent).not.toContain("own browser");
  });

  it("in a headset whose browser can't open it, doesn't send them to a headset's browser", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (X11; Linux x86_64; Quest 2) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/9.0 Chrome/138.0.0.0 VR Safari/537.36");
    try {
      await open();
      expect(await screen.findByText(/^This headset’s browser can’t open it\. Update the headset, or open this page in another browser on it\./)).toBeTruthy();
      expect(screen.getByRole("link", { name: "Play on this screen" }).getAttribute("href")).toBe("/play");
      expect(document.querySelector('#xr-none a[href*="oculus.com"]')).toBeNull();
    } finally { vi.restoreAllMocks(); }
  });

  it("notices a headset that's plugged in after the page was opened", async () => {
    const modes: string[] = [], xr = Object.assign(new EventTarget(), { isSessionSupported: (m: string) => Promise.resolve(modes.includes(m)) });
    Object.defineProperty(navigator, "xr", { configurable: true, value: xr });
    await open();
    await screen.findByRole("heading", { level: 1, name: "Purna for headsets" });
    modes.push("immersive-vr");
    act(() => { xr.dispatchEvent(new Event("devicechange")); });
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given?.mode).toBe("immersive-vr"));
  });

  it("offers only the settings a headset can use", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByText(/hold still for 1.5 seconds instead of pinching/)).toBeTruthy();
    expect(within(sheet).getByText(/In the headset the other hand then does nothing/)).toBeTruthy();
    expect((within(sheet).getByRole("radio", { name: "Either hand" }) as HTMLInputElement).checked).toBe(true);
    for (const id of ["check-start", "opt-practice", "opt-bisect"]) expect(document.getElementById(id), id).toBeNull();
    expect(within(sheet).queryByText(/feel what it's like/)).toBeNull();
    expect(sheet.textContent).not.toContain("six bells");
  });

  it("explains a headset that won't open, and stays ready to try again", async () => {
    fakeXr(["immersive-ar"]);
    headset.fail = "no headset";
    await open();
    fireEvent.click(await start());
    await waitFor(() => expect(document.getElementById("xr-note")?.textContent).toContain("no headset"));
    expect(await start()).toBeTruthy();
  });
});

describe("the /xr page, during a sitting", () => {
  it("gives the headset the person's settings and the words for them", async () => {
    fakeXr(["immersive-ar"]);
    await open();
    await start();
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("radio", { name: "Apples" }));
    fireEvent.click(screen.getByRole("radio", { name: "Right" }));
    fireEvent.click(document.getElementById("opt-dwell")!);
    fireEvent.click(screen.getByRole("radio", { name: "Left hand" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given).toBeTruthy());
    const o = headset.given!;
    expect(o.set()).toMatchObject({ theme: "apples", side: "R", dwell: true, hand: "L", learn: true, theirs: false });
    expect(o.words(false)).toMatchObject({ place: "Where’s your table?", placeHow: "Look at it, then pinch.", placeHold: "Look at it and hold still.", end: "Finish", feel: "How did that feel?" });
    expect([o.words(false).how("cups", "look"), o.words(false).how("cups", "pinch"), o.words(false).how("cups", "trigger")]).toEqual([XR.en.holdOther, XR.en.pinchOther, XR.en.pullOther]);
    expect(o.words(false).find.apples).toBe("Find the whole apples.");
    expect(o.deal(true).settings).toMatchObject({ side: "R", theme: "apples", hand: "L", input: "dwell", drift: false, far: false, bisect: false });
  });

  it("keeps on this device what's chosen inside, and shows the rule again for a new thing on the table", async () => {
    keepSettings({ ...USUAL, practice: false });
    const o = await enter();
    expect(o.set()).toMatchObject({ theme: "lamps", side: "L", learn: false });
    act(() => o.change({ theme: "biscuits" }));
    expect(o.set()).toMatchObject({ theme: "biscuits", learn: true });
    act(() => o.change({ side: "R" }));
    act(() => o.change({ learned: true }));
    expect(o.set()).toMatchObject({ theme: "biscuits", side: "R", learn: false });
    expect(o.deal(false).settings).toMatchObject({ theme: "biscuits", side: "R" });
    expect(JSON.parse(localStorage.getItem("purna.settings")!)).toMatchObject({ theme: "biscuits", side: "R", practice: false });
  });

  it("says on the page what the headset says, with its buttons, and a headset closed too early says so", async () => {
    const o = await enter();
    await waitFor(() => expect(document.getElementById("xr-live")!.hidden).toBe(false));
    act(() => o.onStatus({ screen: "round", found: 2, whole: 8, caption: "Find the whole lamps.", detail: "Pinch each one.", pills: [{ id: "finish", label: "Finish", main: false }] }));
    expect(document.getElementById("xr-caption")!.textContent).toBe("Find the whole lamps.");
    expect(document.getElementById("xr-detail")!.textContent).toBe("Pinch each one.");
    expect(document.getElementById("xr-count")!.textContent).toBe("2 of 8 found");
    fireEvent.click(document.getElementById("xr-finish")!);
    expect(headset.pressed).toEqual(["finish"]);
    fireEvent.click(document.getElementById("xr-end")!);
    await waitFor(() => expect(document.getElementById("xr-note")!.textContent).toContain("closed before the round began"));
    expect(await start()).toBeTruthy();
  });
});

describe("the /xr page, when the headset comes off", () => {
  it("asked inside already: straight to the flower and Save, kept as a round from a headset", async () => {
    const o = await enter();
    const { kept } = play(o, 3, 0);
    expect(played()).toHaveLength(1);                                   // kept the moment it ended, still inside
    expect(played()[0].comfort).toBeUndefined();
    act(() => { expect(o.felt("tired").comfort).toBe("tired"); });
    expect(played()).toHaveLength(1);
    act(() => o.onEnd({ rounds: 1, cut: false }));
    await waitFor(() => expect(document.getElementById("result-h")).toBe(document.activeElement));
    expect(screen.queryByRole("heading", { name: "How did that feel?" })).toBeNull();
    expect(document.getElementById("save-open")).toBeTruthy();
    expect(document.getElementById("save-also")).toBeNull();
    const [s] = played();
    expect(s).toMatchObject({ sessionId: kept.sessionId, comfort: "tired" });
    expect(s.lensVersion).toMatch(/-webxr$/);
    expect(Number(sessionStorage.getItem("purna.activeS"))).toBe(20);
  });

  describe("and the page was loaded again before anyone pressed Save", () => {
    const reloaded = () => vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "reload" }] as unknown as PerformanceEntryList);
    afterEach(() => vi.restoreAllMocks());

    it("offers the sitting once more, the last round first", async () => {
      const o = await enter(), a = play(o, 3, 0);
      act(() => { o.felt("fine"); });
      const b = play(o, 4, 100);
      act(() => { o.felt("tired"); });
      cleanup();                                                         // the browser drops the page, with the headset still on
      await open();
      await waitFor(() => expect(document.getElementById("result-h")).toBe(document.activeElement));
      const n = b.kept.near;
      expect(document.getElementById("result-h")!.textContent).toBe(says(n));
      expect(document.getElementById("save-h")).toBeTruthy();
      expect(document.getElementById("save-also")!.textContent).toBe("The round before it is saved too.");
      expect(played().map((s) => s.sessionId)).toEqual([b.kept.sessionId, a.kept.sessionId]);
    });

    it("asks how it felt where nobody had been asked, and keeps the answer with the round", async () => {
      const { kept } = play(await enter(), 1, 0);
      cleanup();
      await open();
      expect(await screen.findByRole("heading", { name: "How did that feel?" })).toBeTruthy();
      fireEvent.click(document.getElementById("comfort-fine")!);
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      expect(played().map((s) => [s.sessionId, s.comfort])).toEqual([[kept.sessionId, "fine"]]);
    });

    it("once it has been shown, only loading the page again brings it back, and the next person who opens it starts afresh", async () => {
      const o = await enter();
      play(o, 3, 0);
      act(() => { o.felt("fine"); o.onEnd({ rounds: 1, cut: false }); });
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      cleanup();
      await open();
      await start();
      cleanup();
      reloaded();
      await open();
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      // Another sitting begins: the last one is over for good.
      headset.given = null;
      fireEvent.click(document.getElementById("play-again")!);
      await waitFor(() => {                                              // straight on, or by Start while what runs in there is on its way
        const b = document.getElementById("xr-start") as HTMLButtonElement | null;
        if (!headset.given && b && !b.disabled) fireEvent.click(b);
        expect(headset.given).toBeTruthy();
      });
      cleanup();
      await open();
      await start();
    });

    it("leaves out what's on the family's page already", async () => {
      const o = await enter(), a = play(o, 3, 0);
      act(() => { o.felt("fine"); });
      const b = play(o, 4, 100);
      act(() => { o.felt("fine"); });
      cleanup();
      localStorage.setItem("purna.familyKey", "k".repeat(40));
      const there = [b.kept].map(toCard);
      vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ patient: { name: "Dad" }, sessions: there, shares: [], notes: [], plan: null }), { status: 200, headers: { "content-type": "application/json" } })));
      reloaded();
      await open();
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      const n = a.kept.near;
      expect(document.getElementById("result-h")!.textContent).toBe(says(n));
      cleanup();
      there.push(toCard(a.kept));
      await open();
      await start();
      expect(document.getElementById("result-h")).toBeNull();
    });
  });

  describe("and another sitting comes to nothing", () => {
    const offered = () => document.getElementById("xr-unsaved")?.textContent;
    /** The browser drops the page, and nothing on it gets to say or do anything any more. */
    function dropped() { const was = Object.entries({ ...sessionStorage }); cleanup(); sessionStorage.clear(); for (const [k, v] of was) sessionStorage.setItem(k, v as string); }
    /** A round, its flower on the page, and "Another round" pressed. */
    async function twice() {
      const o = await enter(), { kept } = play(o, 3, 0);
      act(() => { o.felt("fine"); o.onEnd({ rounds: 1, cut: false }); });
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      headset.given = null;
      return { kept, said: document.getElementById("result-h")!.textContent, again: () => fireEvent.click(document.getElementById("play-again")!) };
    }
    async function seen(said: string | null) {
      fireEvent.click(document.getElementById("xr-last")!);
      await waitFor(() => expect(document.getElementById("result-h")).toBe(document.activeElement));
      expect(document.getElementById("result-h")!.textContent).toBe(said);
      expect(document.getElementById("save-when")!.textContent).toMatch(/10:00/);
      expect(document.getElementById("save-h")).toBeTruthy();
    }

    it("closed before the round began: the one before it is still there to save", async () => {
      const { said, again } = await twice();
      expect(offered()).toBeUndefined();
      again();
      await waitFor(() => expect(headset.given).toBeTruthy());
      act(() => headset.given!.onEnd({ rounds: 0, cut: false }));
      await waitFor(() => expect(offered()).toBe("One round isn’t saved yet.See how it went"));
      expect(document.getElementById("xr-note")!.textContent).toBe(XR.en.closed);
      await seen(said);
    });

    it("the headset didn't open, or they pressed Done in there: the same, and Done is nothing to warn about", async () => {
      const { said, again } = await twice();
      headset.fail = "no headset";
      again();
      await waitFor(() => expect(document.getElementById("xr-note")?.textContent).toContain("no headset"));
      expect(offered()).toContain("One round isn’t saved yet.");
      headset.fail = null;
      fireEvent.click(await start());
      await waitFor(() => expect(headset.given).toBeTruthy());
      act(() => headset.given!.onEnd({ rounds: 0, cut: false, done: true }));
      await waitFor(() => expect(offered()).toContain("One round isn’t saved yet."));
      expect(document.getElementById("xr-note")).toBeNull();
      await seen(said);
    });

    it("the browser dropped the page in the middle of the second round: it says that one is gone, and offers the first", async () => {
      const { kept, said, again } = await twice();
      again();
      await waitFor(() => expect(headset.given).toBeTruthy());
      act(() => { headset.given!.deal(false).start(100); });
      dropped();
      await open();
      await start();
      expect(document.getElementById("xr-note")!.textContent).toBe(XR.en.lost);
      expect(offered()).toContain("One round isn’t saved yet.");
      await seen(said);
      expect(played().map((s) => s.sessionId)).toEqual([kept.sessionId]);
      cleanup();
      await open();
      await start();
      expect(document.getElementById("xr-note"), "said once").toBeNull();
    });

    it("dropped in the second round of one sitting: the first comes back by itself, and it says that the second is gone", async () => {
      const o = await enter();
      play(o, 3, 0);
      act(() => { o.felt("fine"); o.deal(false).start(100); });
      dropped();
      await open();
      await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
      expect(document.getElementById("xr-lost")!.textContent).toBe(XR.en.lost);
    });
  });

  it("a check the therapist asked for is still to be done after somebody else tried it", async () => {
    localStorage.setItem("purna.familyKey", "k".repeat(40));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ patient: { name: "Dad" }, sessions: [], shares: [], notes: [], plan: { preset: "standard", hintDelayS: 4, check: true, setAt: "2026-12-22T09:00:00.000Z" } }), { status: 200, headers: { "content-type": "application/json" } })));
    fakeXr(["immersive-ar"]);
    await open();
    expect(await screen.findByRole("heading", { level: 1, name: "Time for a check." })).toBeTruthy();
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given).toBeTruthy());
    const o = headset.given!;
    expect(o.set()).toMatchObject({ check: true, theirs: true });
    play(o, 3, 0);
    act(() => { o.felt("fine"); });
    play(o, 3, 100);
    act(() => { o.felt("fine"); o.onEnd({ rounds: 2, cut: false }); });
    const button = () => document.getElementById("play-again")!.textContent;
    await waitFor(() => expect(document.getElementById("save-not")).toBeTruthy());
    expect(button()).toBe("Another round");
    fireEvent.click(document.getElementById("save-not")!);             // the usual one first, then the check before it
    await waitFor(() => expect(document.getElementById("save-when")).toBeTruthy());
    expect(button()).toBe("Play a usual round instead");
    fireEvent.click(document.getElementById("save-not")!);
    await waitFor(() => expect(button()).toBe("Start the check"));
    fireEvent.click(document.getElementById("play-again")!);
    expect(await screen.findByRole("heading", { level: 1, name: "Time for a check." })).toBeTruthy();
    expect(document.getElementById("play-chosen")!.textContent).toContain("Your therapist asked for this check.");
    expect(o.set()).toMatchObject({ check: true, theirs: true });
  });

  it("closed before anyone was asked: the page asks, once", async () => {
    const o = await enter();
    play(o, 1, 0);
    act(() => o.onEnd({ rounds: 1, cut: false }));
    expect(await screen.findByRole("heading", { name: "How did that feel?" })).toBe(document.activeElement);
    fireEvent.click(document.getElementById("comfort-fine")!);
    await waitFor(() => expect(document.getElementById("result-h")).toBe(document.activeElement));
    expect(played()).toHaveLength(1);
    expect(played()[0].comfort).toBe("fine");
  });

  it("after Dizzy, says what to do first and offers no other round", async () => {
    const o = await enter();
    play(o, 1, 0);
    act(() => { o.felt("dizzy"); o.onEnd({ rounds: 1, cut: false }); });
    expect((await screen.findByText(/call your local emergency number/)).closest("#dizzy-advice")).toBeTruthy();
    expect(document.getElementById("comfort-fine")).toBeNull();
    fireEvent.click(document.getElementById("play-see")!);
    await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
    expect(document.getElementById("play-again")).toBeNull();
  });

  it("a Dizzy pinched by mistake is taken back on the page, which asks again", async () => {
    const o = await enter();
    play(o, 1, 0);
    act(() => { o.felt("dizzy"); o.onEnd({ rounds: 1, cut: false }); });
    fireEvent.click(await screen.findByRole("button", { name: "I pressed the wrong one" }));
    expect(screen.getByRole("heading", { name: "How did that feel?" })).toBe(document.activeElement);
    expect(played()[0].comfort).toBeUndefined();
    fireEvent.click(document.getElementById("comfort-fine")!);
    await waitFor(() => expect(document.getElementById("play-again")).toBeTruthy());
    expect(played().map((s) => s.comfort)).toEqual(["fine"]);
  });

  it("several rounds in one sitting: each kept as one, the level following on, the last one shown", async () => {
    const o = await enter();
    const first = play(o, 99, 0);                                       // everything found, twice: the third table has more on it
    act(() => { o.felt("fine"); });
    const second = play(o, 99, 100);
    act(() => { o.felt("fine"); });
    const third = play(o, 2, 200);
    act(() => { o.felt("tired"); });
    expect([first, second, third].map((r) => r.e.settings.preset)).toEqual(["easy", "easy", "standard"]);
    expect(played().map((s) => [s.sessionId, s.comfort])).toEqual([[third.kept.sessionId, "tired"], [second.kept.sessionId, "fine"], [first.kept.sessionId, "fine"]]);
    expect(new Set(played().map((s) => s.sessionId)).size).toBe(3);
    expect(Number(sessionStorage.getItem("purna.activeS"))).toBe(60);
    expect(o.restDue()).toBe(false);
    act(() => o.onEnd({ rounds: 3, cut: false }));
    await waitFor(() => expect(document.getElementById("result-h")).toBeTruthy());
    const n = third.kept.near;
    expect(n.leftHits + n.rightHits).toBe(2);
    expect(document.getElementById("result-h")!.textContent).toBe(says(n));
    fireEvent.click(document.getElementById("save-open")!);
    expect(document.getElementById("save-also")!.textContent).toBe("The 2 rounds before it are saved too.");
    expect(document.getElementById("xr-rise")!.textContent).toBe("Stay sitting for two minutes. Then get up slowly.");
  });

  it("Save sends every round of the sitting to the family's page, and a connection that drops on the way makes no second page", async () => {
    const sent: { path: string; id?: string }[] = [];
    let away = true;                                                    // the connection drops after the page is made
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      const path = String(url).replace("/api/v1", ""), body = JSON.parse(String(init?.body ?? "{}")) as { session?: SessionJson };
      if (path === "/me/import" && away) { away = false; throw new TypeError("offline"); }
      sent.push({ path, id: body.session?.sessionId });
      return new Response(JSON.stringify(path === "/sessions" ? { pairCode: "PETAL-1" } : path === "/pair" ? { familyKey: "k".repeat(40), patient: { name: "Dad" } } : {}), { status: 201, headers: { "content-type": "application/json" } });
    }));
    const o = await enter(), a = play(o, 3, 0), b = play(o, 4, 100);
    act(() => { o.felt("fine"); o.onEnd({ rounds: 2, cut: false }); });
    fireEvent.click(await screen.findByRole("button", { name: "Keep this flower" }));
    fireEvent.change(await screen.findByLabelText("Who played?"), { target: { value: "Dad" } });
    fireEvent.click(document.getElementById("save-go")!);
    await screen.findByText(/^Kept on this device for now\. It goes to Dad’s page/);
    fireEvent(window, new Event("online"));
    await screen.findByText("It’s on Dad’s page.");
    expect(sent.map((s) => s.path)).toEqual(["/sessions", "/pair", "/me/import", "/me/import"]);
    expect(sent[0].id).toBe(b.kept.sessionId);
    expect(new Set(sent.slice(2).map((s) => s.id))).toEqual(new Set([a.kept.sessionId, b.kept.sessionId]));
  });

  it("plays the round a therapist chose once, then the usual ones", async () => {
    localStorage.setItem("purna.familyKey", "k".repeat(40));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ patient: { name: "Dad" }, sessions: [], shares: [], notes: [], plan: { preset: "hard", hintDelayS: 9, side: "R", cueMode: "light" } }), { status: 200, headers: { "content-type": "application/json" } })));
    fakeXr(["immersive-ar"]);
    await open();
    await waitFor(() => expect(document.getElementById("play-chosen")).toBeTruthy());
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given).toBeTruthy());
    const o = headset.given!;
    expect(o.set()).toMatchObject({ theirs: true, side: "R" });
    const theirs = play(o, 1, 0);
    expect(theirs.e.settings).toMatchObject({ preset: "hard", hintDelayS: 9, side: "R", cueMode: "light" });
    act(() => { o.felt("fine"); });
    expect(o.set()).toMatchObject({ theirs: false, side: "L" });
    const usual = play(o, 1, 100);
    expect(usual.e.settings).toMatchObject({ side: "L", cueMode: "both" });
    expect(played()).toHaveLength(2);
  });

  it("plays what a therapist chose for every round, round after round, until one feels dizzy; what's on the table stays theirs to pick", async () => {
    localStorage.setItem("purna.familyKey", "k".repeat(40));
    const every = { preset: "hard", hintDelayS: 9, side: "R", cueMode: "light", stands: true, setAt: "2026-12-22T09:00:00.000Z" };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ patient: { name: "Dad" }, sessions: [], shares: [], notes: [], plan: every, standing: every }), { status: 200, headers: { "content-type": "application/json" } })));
    fakeXr(["immersive-ar"]);
    await open();
    await waitFor(() => expect(document.getElementById("play-chosen")).toBeTruthy());
    expect(screen.getByRole("radio", { name: "Teacups" })).toBeTruthy();
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given).toBeTruthy());
    const o = headset.given!;
    for (const [from, feel] of [[0, "fine"], [100, "dizzy"]] as const) {
      expect(o.set()).toMatchObject({ theirs: true, side: "R" });
      expect(play(o, 1, from).e.settings).toMatchObject({ preset: "hard", hintDelayS: 9, side: "R", cueMode: "light" });
      act(() => { o.felt(feel); });
    }
    expect(o.set()).toMatchObject({ theirs: false, side: "L" });
    expect(play(o, 1, 200).e.settings.preset).not.toBe("hard");
  });

  it("plays a check from /xr?check: lamps whatever is usual, the rule again, the fixed table, then usual rounds", async () => {
    history.replaceState(null, "", "/xr?check");
    try {
      keepSettings({ ...USUAL, practice: false, theme: "cups", side: "R", hand: "R" });
      fakeXr(["immersive-ar"]);
      await open();
      expect(await screen.findByRole("heading", { level: 1, name: "Time for a check." })).toBeTruthy();
      fireEvent.click(await start());
      await waitFor(() => expect(headset.given).toBeTruthy());
      const o = headset.given!;
      expect(o.set()).toMatchObject({ check: true, theirs: false, theme: "lamps", side: "R", learn: true });
      expect(o.words(false).check).toMatchObject({ title: "Time for a check.", line: "This time no bell rings. Press Done when you think you’ve found them all.", done: "Done" });
      for (const l of o.words(false).check.aloud) expect(spokenLines("en"), l).toContain(l);
      act(() => o.change({ learned: true }));                                          // the rule comes back at every check
      expect(o.set().learn).toBe(true);
      const { e, kept } = play(o, 3, 0);
      expect(e.settings).toMatchObject({ check: "A", side: "R", theme: "lamps", hand: "R" });
      expect(e.items("near")).toHaveLength(40);
      expect(kept.settings.check).toBe("A");
      expect(o.set()).toMatchObject({ check: false, theme: "cups", learn: false });
      act(() => { o.felt("fine"); o.onEnd({ rounds: 1, cut: false }); });
      expect((await screen.findByText(/The next check can be laid beside this one\./)).id).toBe("check-before");
    } finally { history.replaceState(null, "", "/"); }
  });

  it("a round nobody could see any more isn't counted, and the page says so, beside the one before it if there was one", async () => {
    const o = await enter();
    act(() => { o.deal(false).start(0); o.onEnd({ rounds: 0, cut: false, lost: true }); });
    expect((await screen.findByText(XR.en.lost)).closest("[id]")!.id).toBe("xr-note");
    expect(played()).toHaveLength(0);
    headset.given = null;
    fireEvent.click(await start());
    await waitFor(() => expect(headset.given).toBeTruthy());
    const p = headset.given!;
    play(p, 3, 0);
    act(() => { p.felt("fine"); p.deal(false).start(100); p.onEnd({ rounds: 1, cut: false, lost: true }); });
    expect((await screen.findByText(XR.en.lost)).closest("#xr-lost")).toBeTruthy();
    expect(document.getElementById("save-open")).toBeTruthy();
    expect(played()).toHaveLength(1);
  });

  it("doesn't count a check that was cut short, and says so", async () => {
    history.replaceState(null, "", "/xr?check");
    try {
      const o = await enter();
      act(() => { o.deal(false).start(0); o.onEnd({ rounds: 0, cut: true }); });
      expect((await screen.findByText(XR.en.cut)).closest("[id]")!.id).toBe("xr-note");
      expect(played()).toHaveLength(0);
    } finally { history.replaceState(null, "", "/"); }
  });
});

describe("the words", () => {
  it("are there in every language, on the page and in the headset", async () => {
    const keys = Object.keys(XR.en) as (keyof typeof XR.en)[];
    const said = (l: Lang, k: (typeof keys)[number]) => { const v = XR[l][k]; return typeof v === "function" ? (v as (a: number, b: number) => string)(2, 8) : typeof v === "object" ? Object.values(v).join(" | ") : v; };
    const phone = (l: Lang) => Object.entries(XR[l].phone);
    for (const { code } of LANGS) if (code !== "en") for (const [k, v] of phone(code)) expect(v, `${code}.phone.${k}`).not.toBe(XR.en.phone[k as keyof typeof XR.en.phone]);
    for (const { code } of LANGS) for (const k of keys) {
      expect(said(code, k), `${code}.${k}`).toBeTruthy();
      if (code === "en") continue;
      expect(said(code, k), `${code}.${k}`).not.toBe(said("en", k));
      if (code === "hi") expect(said(code, k), `${code}.${k}`).toMatch(/[\u0900-\u097f]/);
      if (code === "gu") expect(said(code, k), `${code}.${k}`).toMatch(/[\u0a80-\u0aff]/);
    }
    for (const v of keys.map((k) => said("en", k))) expect(v).not.toMatch(/—|!|\bgame\b|rehab|score|patient/i);
    fakeXr(["immersive-ar"]);
    await open("fr");
    fireEvent.click(await screen.findByRole("button", { name: "Commencer dans le casque" }));
    await waitFor(() => expect(headset.given?.words(false).place).toBe("Où est votre table ?"));
    expect(headset.given!.words(false).bell("L")).toContain("gauche");
    expect(headset.given!.words(false).start).toBe("Commencer");
  });
});

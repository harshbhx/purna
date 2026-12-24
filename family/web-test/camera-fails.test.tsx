// /xr on a phone, when the lamps can't be laid on the table through its camera. There are many ways for that, and most of them are
// nobody's fault: somebody pressed Block, Google's AR service is missing, the room is dark, the page was opened inside WhatsApp.
// Every one of them has to end the same way: one plain sentence, and a round on the phone's screen one press away.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import type { XrOptions, XrStatus } from "@/components/purna/xr";
import { LANGS, type Lang } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { inPocket } from "@/lib/xr-support";
import { XR } from "@/lib/xr-text";
import { Xr } from "@/pages/Xr";

type Way = (o: XrOptions) => Promise<{ end: () => void; press: () => void; ask: () => void; watched: () => void; held: boolean }>;
const phone = vi.hoisted(() => ({ does: null as unknown as Way, given: null as null | XrOptions, depth: null as unknown, ended: 0 }));
vi.mock("@/components/purna/xr", () => ({
  fetchModels: () => Promise.resolve(),
  startXr: (o: XrOptions) => { phone.given = o; phone.depth = (history.state as { purna?: number } | null)?.purna; return phone.does(o); },
}));
vi.mock("@/components/purna/table/search-on-table", async (actual) => ({ ...(await actual<typeof import("@/components/purna/table/search-on-table")>()), canDraw: () => false }));

const UA = {
  chrome: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Mobile Safari/537.36",
  app: "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/149.0.0.0 Mobile Safari/537.36",
  firefox: "Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  laptop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
  quest: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/138.0.0.0 VR Safari/537.36",
};
const WHY = "Failed to execute 'requestSession' on 'XRSystem'";
const no = (name: string): Way => () => Promise.reject(new DOMException(WHY, name));
const live = (o: XrOptions) => ({ end: () => { phone.ended++; o.onEnd({ rounds: 0, cut: false }); }, press() {}, ask() {}, watched() {}, held: true });
/** A phone's browser, with what it says it can open. */
async function open({ ua = UA.chrome, modes = ["immersive-ar", "immersive-vr"] as string[] | null, lang = "en" as Lang, at = "/xr" } = {}) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
  if (modes) Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: (m: string) => Promise.resolve(modes.includes(m)) } });
  history.replaceState(null, "", at);
  render(<SiteProvider first={{ lang, text: (await loadText(lang)).text }}><Xr /></SiteProvider>);
}
async function start(lang: Lang = "en") { fireEvent.click(await screen.findByRole("button", { name: XR[lang].phone.start })); }
const instead = () => document.getElementById("xr-instead") as HTMLAnchorElement | null;
const note = () => document.getElementById("xr-note");
const status = (s: Partial<XrStatus>) => act(() => phone.given!.onStatus({ screen: "place", found: 0, whole: 0, caption: "", detail: "", pills: [], ...s }));

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Object.assign(phone, { does: null, given: null, depth: null, ended: 0 }); });
afterEach(() => { cleanup(); delete (navigator as { xr?: unknown }).xr; vi.restoreAllMocks(); vi.useRealTimers(); history.replaceState(null, "", "/"); });

describe("the camera doesn't open", () => {
  it.each([
    ["Block was pressed, or Google's AR service isn't there", no("NotSupportedError"), "If somebody pressed Block"],
    ["the camera wasn't allowed", no("NotAllowedError"), "choose Allow"],
    ["it was closed while it was opening", no("AbortError"), "closed before the round began"],
    ["something else has the camera", no("InvalidStateError"), "didn’t open"],
    ["the press was too long ago", no("SecurityError"), "didn’t open"],
    ["nothing can be drawn", () => Promise.reject(new Error("Error creating WebGL context.")), "didn’t open"],
  ] as [string, Way, string][])("%s: one plain sentence, and the round on this screen is the thing to press", async (_, does, says) => {
    phone.does = does;
    await open();
    await start();
    await waitFor(() => expect(note()?.textContent).toContain(says));
    expect(note()!.textContent, "the browser's own words are nothing for them").not.toMatch(/requestSession|WebGL/);
    expect([instead()?.getAttribute("href"), instead()?.textContent]).toEqual(["/play", "Play on this screen"]);
    expect(screen.getAllByRole("link", { name: "Play on this screen" }), "once is enough").toHaveLength(1);
    expect(screen.queryByRole("button", { name: /virtual room/ }), "a phone's virtual room is its screen split in two").toBeNull();
    expect(document.querySelectorAll("#xr-setup .bg-marigold"), "one marigold button").toHaveLength(1);
    expect((screen.getByRole("button", { name: "Start with the camera" }) as HTMLButtonElement).disabled, "and the camera can be tried again").toBe(false);
  });
  it.each(LANGS.map((l) => l.code))("in their own language (%s)", async (lang) => {
    phone.does = no("NotSupportedError");
    await open({ lang });
    await start(lang);
    await waitFor(() => expect(note()?.textContent).toBe(XR[lang].phone.blocked));
    expect(instead()!.textContent).toBe(XR[lang].screen);
  });
  it("a check stays a check", async () => {
    phone.does = no("NotSupportedError");
    await open({ at: "/xr?check" });
    await start();
    await waitFor(() => expect(instead()?.getAttribute("href")).toBe("/play?check"));
  });
  it("whoever tries the page out for us still sees the browser's own words", async () => {
    phone.does = no("OperationError");
    await open({ at: "/xr?test" });
    fireEvent.click(await screen.findByRole("button", { name: /^Start the test/ }));
    await waitFor(() => expect(note()?.textContent).toContain(WHY));
  });
  it("the next try takes the sentence and the offer away again", async () => {
    phone.does = no("NotAllowedError");
    await open();
    await start();
    await waitFor(() => expect(instead()).toBeTruthy());
    phone.does = () => new Promise(() => {});
    await start();
    expect([note(), instead()]).toEqual([null, null]);
  });
});

describe("the camera takes its time", () => {
  it("and the round on this screen is offered beside the wait, because it may never open", async () => {
    phone.does = () => new Promise(() => {});
    await open();
    const button = await screen.findByRole("button", { name: "Start with the camera" });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    fireEvent.click(button);
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(instead(), "two questions can take somebody a few seconds").toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(4500); });
    expect(instead()!.getAttribute("href")).toBe("/play");
    expect(note()).toBeNull();
  });
  it("shows what's going on, with a way out, from the moment the picture of the camera is there", async () => {
    let ended = 0;
    phone.does = (o) => { o.onOpen!({ held: true, end: () => { ended++; } }); return new Promise(() => {}); };
    await open();
    await start();
    await waitFor(() => expect(document.getElementById("xr-live")!.hidden).toBe(false));
    expect(document.getElementById("xr-caption")!.textContent).toBe("Opening the camera…");
    fireEvent.click(document.getElementById("xr-end")!);
    expect(ended).toBe(1);
  });
  it("goes back to the first screen when it closes before it's ready", async () => {
    phone.does = async (o) => { o.onOpen!({ held: true, end() {} }); await Promise.resolve(); throw new DOMException("closed", "AbortError"); };
    await open();
    await start();
    await waitFor(() => expect(note()?.textContent).toContain("closed before the round began"));
    expect(document.getElementById("xr-live")!.hidden).toBe(true);
    expect(instead()).toBeTruthy();
  });
});

describe("the camera is open", () => {
  it("and closes by itself before a round: the same offer", async () => {
    phone.does = async (o) => live(o);
    await open();
    await start();
    await waitFor(() => expect(document.getElementById("xr-live")!.hidden).toBe(false));
    act(() => phone.given!.onEnd({ rounds: 0, cut: false }));
    expect(note()!.textContent).toContain("closed before the round began");
    expect(instead()!.getAttribute("href")).toBe("/play");
  });
  it("but Finish was pressed: nobody asks them for anything", async () => {
    phone.does = async (o) => live(o);
    await open();
    await start();
    await waitFor(() => expect(phone.given).toBeTruthy());
    act(() => phone.given!.onEnd({ rounds: 0, cut: false, done: true }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Start with the camera" })).toBeTruthy());
    expect([note(), instead()]).toEqual([null, null]);
  });
  it("and the phone can't tell where it is: the way out over its picture leads to the round, and closes the camera", async () => {
    phone.does = async (o) => live(o);
    await open();
    await start();
    await waitFor(() => expect(document.getElementById("xr-live")!.hidden).toBe(false));
    status({});
    expect(document.getElementById("xr-caption")!.textContent, "never an empty picture").toBe("Opening the camera…");
    status({ caption: XR.en.phone.seek, pills: [{ id: "flat", label: "Play on this screen", main: true }] });
    const out = document.getElementById("xr-out")!;
    expect([out.tagName, out.getAttribute("href")]).toEqual(["A", "/play"]);
    out.addEventListener("click", (e) => e.preventDefault());              // jsdom goes nowhere
    fireEvent.click(out);
    expect(phone.ended).toBe(1);
  });
});

describe("a phone that has no camera room", () => {
  it.each([
    ["no Google AR service: Chrome offers a cardboard viewer only", UA.chrome, ["immersive-vr"], XR.en.phone.away],
    ["an Android phone that offers nothing", UA.chrome, [], XR.en.phone.away],
    ["an iPhone, where no browser can", UA.iphone, null, XR.en.phone.away],
    ["the browser inside WhatsApp or Instagram", UA.app, null, XR.en.phone.other],
    ["the same, if it says it has WebXR and then can't", UA.app, [], XR.en.phone.other],
    ["Firefox", UA.firefox, null, XR.en.phone.other],
  ] as [string, string, string[] | null, string][])("%s: says so in a sentence about phones, and has the round", async (_, ua, modes, says) => {
    await open({ ua, modes });
    expect(await screen.findByText(says)).toBeTruthy();
    expect(document.querySelector("#xr-none .bg-marigold")!.textContent).toBe("Play on this screen");
    expect(screen.getByRole("link", { name: "Play on this screen" }).getAttribute("href")).toBe("/play");
    expect(document.querySelector("h1")!.textContent, "they came for a round").toBe("Find the whole lamps.");
    // Whoever is offered a viewer is told what holds for a headset; to the others the page is about their phone alone.
    expect(/headset/i.test(document.getElementById("xr-care")!.textContent!)).toBe(!!modes?.includes("immersive-vr"));
  });
  it("is told apart from a laptop and a headset, which go on as they were", async () => {
    expect([UA.chrome, UA.app, UA.firefox, UA.iphone, UA.laptop, UA.quest].map(inPocket)).toEqual([true, true, true, true, false, false]);
    await open({ ua: UA.laptop, modes: null });
    expect(await screen.findByRole("heading", { level: 1, name: "Purna for headsets" })).toBeTruthy();
  });
});

// Somebody wrote in 2020 that a page which adds to its history while Chrome asks about AR closes that question, and Chrome then takes it
// for a no (forum.babylonjs.com, 8939). Ours adds two entries on Start, so that Back leads out of a round and not out of Purna.
it("what Back needs is there before the camera is asked for, and nothing is added while the browser asks", async () => {
  phone.does = () => new Promise(() => {});
  await open();
  await screen.findByRole("button", { name: "Start with the camera" });
  const added = vi.spyOn(history, "pushState");
  await start();
  await waitFor(() => expect(phone.given).toBeTruthy());
  expect(phone.depth).toBe(2);
  const before = added.mock.calls.length;
  await act(async () => { await new Promise((ok) => setTimeout(ok, 60)); });
  expect(added.mock.calls.length).toBe(before);
});

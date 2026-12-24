// Which door Start is (lib/start.ts). Somebody with a headset on types the address and presses Start: that has to lead into the
// headset on every one of them, and Android XR's Chrome calls itself a desktop, so the name alone won't do.
import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const LINUX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const UA = {
  quest: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/39.2.0.0.56.754450099 Chrome/136.0.7103.177 VR Safari/537.36",
  pico: "Mozilla/5.0 (X11; Linux x86_64; PICO 4 Ultra OS5.20.0 like Quest) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/5.0.0 Chrome/125.0.6422.53 VR Safari/537.36 OculusBrowser/7.0",
  vive: "Mozilla/5.0 (Android 10; Mobile VR; rv:105.0) Gecko/105.0 Firefox/105.0 Wolvic/1.3",
  safari: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15",
  linux: LINUX,
  windows: LINUX.replace("X11; Linux x86_64", "Windows NT 10.0; Win64; x64"),
  hololens: LINUX.replace("X11; Linux x86_64", "Windows NT 10.0; Win64; x64") + " Edg/121.0.2277.128",
  specs: LINUX.replace("X11; Linux x86_64", "Linux; Android 14; SPECS"),
  tablet: LINUX.replace("X11; Linux x86_64", "Linux; Android 10; K"),
  phone: LINUX.replace("X11; Linux x86_64", "Linux; Android 10; K").replace(" Safari", " Mobile Safari"),
};
/** A browser: what it calls itself, what it can open (null: it has no WebXR at all), and what kind of thing it says it runs on. */
function browser(ua: string, can: { ar?: boolean; vr?: boolean } | null, forms?: string[]) {
  const xr = can && Object.assign(new EventTarget(), { can, isSessionSupported: vi.fn(async (m: string) => !!(m === "immersive-ar" ? xr!.can.ar : xr!.can.vr)) });
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
  Object.defineProperty(navigator, "xr", { configurable: true, value: xr ?? undefined });
  Object.defineProperty(navigator, "userAgentData", { configurable: true, value: forms && { getHighEntropyValues: async () => ({ formFactors: forms }) } });
  return xr;
}
beforeEach(() => vi.resetModules());                               // what it found out is kept for as long as a page is open
afterEach(() => { cleanup(); vi.restoreAllMocks(); browserGone(); });
const browserGone = () => { for (const k of ["xr", "userAgentData"]) Reflect.deleteProperty(navigator, k); };

/** What Start is, once the browser has answered. */
async function door() {
  const { useStart } = await import("@/lib/start");
  function Start() { const s = useStart(); return <a href={s.href}>{s.door}</a>; }
  await act(async () => { render(<Start />); });
  const a = screen.getByRole("link");
  return [a.textContent, a.getAttribute("href")];
}

describe("Start", () => {
  it.each([
    ["a Quest", UA.quest, { ar: true, vr: true }, undefined],
    ["a PICO", UA.pico, { ar: true, vr: true }, undefined],
    ["a Vive Focus Vision", UA.vive, { vr: true }, undefined],
    ["a Vision Pro, whose Safari calls itself a Mac's", UA.safari, { vr: true }, undefined],
    ["a Galaxy XR or an Aura, whose Chrome calls itself a desktop's", UA.linux, { ar: true, vr: true }, ["XR"]],
    ["one that says neither", UA.linux, { ar: true, vr: true }, ["Desktop"]],
    ["SPECS", UA.specs, { ar: true }, ["XR"]],
    ["a HoloLens", UA.hololens, { ar: true }, undefined],
    ["a Steam Frame, which has no picture of the room for a page", UA.linux, { vr: true }, ["Desktop"]],
  ])("on %s it leads into the headset", async (_, ua, can, forms) => {
    browser(ua, can, forms);
    expect(await door()).toEqual(["headset", "/xr"]);
  });

  it.each([
    ["a computer", UA.windows, { }, ["Desktop"]],
    ["a computer whose browser has no WebXR", UA.windows, null, undefined],
    ["Safari on a Mac", UA.safari, null, undefined],
    // Both can show the table through their camera, and all of them offer a room for a cardboard viewer. They're held, not worn.
    ["an Android phone", UA.phone, { ar: true, vr: true }, ["Mobile"]],
    ["an Android tablet", UA.tablet, { ar: true, vr: true }, ["Tablet"]],
    ["a tablet that asks for desktop pages", UA.linux, { ar: true, vr: true }, ["Tablet"]],
    ["a phone that says nothing about itself", UA.phone, { ar: true, vr: true }, undefined],
  ])("on %s it's the table on the screen", async (_, ua, can, forms) => {
    browser(ua, can, forms);
    expect(await door()).toEqual(["screen", "/play"]);
  });

  it("on a computer with a headset plugged in it's either: the screen they're looking at, with the headset offered beside it", async () => {
    browser(UA.windows, { vr: true }, ["Desktop"]);
    expect(await door()).toEqual(["either", "/play"]);
  });
  it("and it changes when one is plugged in while the page is open", async () => {
    const xr = browser(UA.windows, { vr: false }, ["Desktop"])!;
    expect(await door()).toEqual(["screen", "/play"]);
    xr.can.vr = true;
    await act(async () => { xr.dispatchEvent(new Event("devicechange")); });
    expect(screen.getByRole("link").textContent).toBe("either");
  });
  it("a browser that won't say is taken for a screen, unless its name says what it is", async () => {
    const xr = browser(UA.linux, { ar: true });
    xr!.isSessionSupported.mockRejectedValue(new DOMException("", "SecurityError"));
    expect(await door()).toEqual(["screen", "/play"]);
  });
  it("asks once, however many buttons there are, and the page drawn ahead of time has the screen's", async () => {
    const xr = browser(UA.linux, { ar: true }, ["XR"])!, { useStart } = await import("@/lib/start");
    function Start() { const s = useStart(); return <a href={s.href}>{s.door}</a>; }
    expect(renderToString(<Start />)).toContain('href="/play"');
    await act(async () => { render(<><Start /><Start /><Start /></>); });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/xr", "/xr", "/xr"]);
    expect(xr.isSessionSupported).toHaveBeenCalledTimes(2);        // its own room, and one of ours
  });
  it("a check goes through the same door", async () => {
    browser(UA.quest, { ar: true });
    const { checkHref, inHeadset, startHref } = await import("@/lib/start");
    expect([startHref(), checkHref(), inHeadset()]).toEqual(["/xr", "/xr?check", true]);
  });

  it("the flat page has a way into the headset, only where there is one", async () => {
    const at = async (ua: string, can: { ar?: boolean; vr?: boolean } | null, forms?: string[], check = false) => {
      vi.resetModules();
      browser(ua, can, forms);
      const { HeadsetDoor } = await import("@/components/purna/headset-door");
      await act(async () => { render(<HeadsetDoor lang="en" check={check} />); });
      const a = screen.queryByRole("link", { name: "Start in the headset" })?.getAttribute("href") ?? null;
      cleanup();
      return a;
    };
    expect(await at(UA.linux, { ar: true, vr: true }, ["XR"])).toBe("/xr");
    expect(await at(UA.windows, { vr: true }, ["Desktop"]), "a headset plugged into a computer").toBe("/xr");
    expect(await at(UA.quest, { ar: true, vr: true }, undefined, true)).toBe("/xr?check");
    expect(await at(UA.phone, { ar: true, vr: true }, ["Mobile"])).toBeNull();
    expect(await at(UA.windows, null)).toBeNull();
  });
});

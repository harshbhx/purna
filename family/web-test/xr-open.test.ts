// Opening a headset (components/purna/xr/opening.ts): what it's asked for, and which way pictures go to it. Several browsers offer
// layers, or say that they have them, and then show nothing at all, so this has to be right before anyone looks.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openSession, present } from "@/components/purna/xr/opening";
import { takesLayers } from "@/lib/xr-support";

const UA = {
  pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
  phone: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36",
  quest: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/138.0.0.0 VR Safari/537.36",
  pico: "Mozilla/5.0 (X11; Linux x86_64; PICO 4 Ultra OS5.20.0 like Quest) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/5.0.0 Chrome/125.0.6422.53 VR Safari/537.36 OculusBrowser/7.0",
  linux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
  visionPro: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15",
};

describe("takesLayers", () => {
  it("only in the two browsers where they've been seen to work", () => {
    expect([UA.quest, UA.pico].map((ua) => takesLayers(ua))).toEqual([true, true]);
    // Chrome 157 with SteamVR: on Windows no picture is ever asked for, on Linux it says it has them and shows black. Chrome 156 on
    // a phone: drawn, and never shown. Safari: three.js drew nothing through them until May 2026.
    expect([UA.pc, UA.linux, UA.phone, UA.visionPro].map((ua) => takesLayers(ua))).toEqual([false, false, false, false]);
  });
});

// three.js without a graphics card: a renderer that notes whether layers were on offer while it joined the session.
const drew = vi.hoisted(() => ({ layers: [] as boolean[], fail: 0, closed: 0 }));
vi.mock("three", async (actual) => ({
  ...(await actual<typeof import("three")>()),
  WebGLRenderer: class {
    domElement = document.createElement("canvas"); info = {}; outputColorSpace = "";
    xr = {
      enabled: false, setReferenceSpaceType() {}, setFramebufferScaleFactor() {}, getHand: () => ({}), getController: () => ({ addEventListener() {} }),
      setSession: async (s: EventTarget) => { s.addEventListener("select", () => {}); drew.layers.push("createProjectionLayer" in (globalThis as unknown as { XRWebGLBinding: { prototype: object } }).XRWebGLBinding.prototype); if (drew.fail-- > 0) throw new Error("no layer today"); },
    };
    setClearColor() {} dispose() { drew.closed++; } forceContextLoss() {}
  },
}));
const session = (...enabledFeatures: string[]) => Object.assign(new EventTarget(), { enabledFeatures }) as unknown as XRSession;
const offered = () => "createProjectionLayer" in (globalThis as unknown as { XRWebGLBinding: { prototype: object } }).XRWebGLBinding.prototype;

describe("showing pictures", () => {
  beforeEach(() => { Object.assign(drew, { layers: [], fail: 0, closed: 0 }); vi.stubGlobal("XRWebGLBinding", class { createProjectionLayer() { /* the browser has the word for it */ } }); });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("draws the older way where the session wasn't given layers, though the browser offers them, and leaves the browser as it was", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.pc);
    const { second, older } = await present(session("viewer", "local"), false);
    expect(drew.layers).toEqual([false]);
    expect([second, older]).toEqual(["", null]);
    expect(offered()).toBe(true);
  });
  it("nor where the session says it was given them, if that browser has shown black before", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.linux);
    await present(session("viewer", "local", "layers"), false);
    expect(drew.layers).toEqual([false]);
  });
  it("draws into layers where they work, and can go back to the older way when no picture is ever asked for", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.quest);
    const { second, older } = await present(session("viewer", "local", "layers"), false);
    expect([drew.layers, second]).toEqual([[true], ""]);
    await older!();
    expect(drew.layers).toEqual([true, false]);
    expect(offered()).toBe(true);
  });
  it("starts over the older way when a layer can't be made, and lets go of the first try", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(UA.quest);
    drew.fail = 1;
    const { second, older } = await present(session("layers"), true);
    expect([drew.layers, drew.closed, second, older]).toEqual([[true, false], 1, "layers", null]);
    expect(offered()).toBe(true);
  });
});

describe("asking for a session", () => {
  const system = (...answers: (XRSession | DOMException)[]) => {
    const asked: [string, XRSessionInit?][] = [];
    return { asked, xr: { requestSession: async (mode: string, init?: XRSessionInit) => { asked.push([mode, init]); const a = answers.shift()!; if (a instanceof DOMException) throw a; return a; } } as unknown as XRSystem };
  };
  afterEach(() => vi.restoreAllMocks());
  it("asks for layers where they're used, and for nothing it won't use anywhere else", async () => {
    const wants = async (ua: string) => { vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua); const { asked, xr } = system(session()); expect((await openSession(xr, "immersive-vr")).second).toBe(""); expect(asked[0][1]!.requiredFeatures).toBeUndefined(); return asked[0][1]!.optionalFeatures; };
    expect(await wants(UA.quest)).toEqual(["hit-test", "hand-tracking", "layers"]);
    expect(await wants(UA.pc)).toEqual(["hit-test", "hand-tracking"]);
    expect(await wants(UA.visionPro), "nor for the hands, where every press comes from the eyes").toEqual(["hit-test"]);
  });
  it("asks again for less when that's refused, but never after a no from the person", async () => {
    const less = system(new DOMException("", "NotSupportedError"), session());
    expect((await openSession(less.xr, "immersive-ar")).second).toBe("plain");
    expect(less.asked[1]).toEqual(["immersive-ar", undefined]);
    const no = system(new DOMException("", "NotAllowedError"), session());
    await expect(openSession(no.xr, "immersive-ar")).rejects.toMatchObject({ name: "NotAllowedError" });
    expect(no.asked).toHaveLength(1);
  });
  // Chrome says "not supported" once somebody has pressed Block. By then their press on Start is too long ago for a second request.
  it("gives the first answer when the second request comes too late after the press", async () => {
    const late = system(new DOMException("blocked", "NotSupportedError"), new DOMException("no press", "SecurityError"));
    await expect(openSession(late.xr, "immersive-ar")).rejects.toMatchObject({ name: "NotSupportedError", message: "blocked" });
    expect(late.asked).toHaveLength(2);
  });
});

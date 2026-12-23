// Opening a headset (components/purna/xr/opening.ts): what it's asked for, and which way pictures go to it. Chrome on a PC and on
// an Android phone offers layers it can't use, and then shows nothing at all, so this has to be right before anyone looks.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openSession, present } from "@/components/purna/xr/opening";
import { takesLayers } from "@/lib/xr-support";

const UA = {
  pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
  phone: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36",
  quest: "Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/41.0 Chrome/138.0.0.0 VR Safari/537.36",
  pico: "Mozilla/5.0 (X11; Linux x86_64; PICO 4 Ultra OS5.20.0 like Quest) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/5.0.0 Chrome/125.0.6422.53 VR Safari/537.36 OculusBrowser/7.0",
};

describe("takesLayers", () => {
  it("goes by what the session says it was given", () => {
    expect(takesLayers(["viewer", "local", "layers"], UA.pc)).toBe(true);
    expect(takesLayers(["viewer", "local"], UA.pc)).toBe(false);          // SteamVR, Chrome 157: no picture is ever asked for
    expect(takesLayers(["viewer", "local", "hit-test", "dom-overlay"], UA.phone)).toBe(false);   // Chrome 156: drawn, and never shown
    expect(takesLayers(undefined, UA.pc)).toBe(false);
  });
  it("except in the two browsers where layers always work", () => {
    expect(takesLayers(["viewer", "local"], UA.quest)).toBe(true);
    expect(takesLayers(undefined, UA.pico)).toBe(true);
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
  it("draws into layers where they work, and can go back to the older way when no picture is ever asked for", async () => {
    const { second, older } = await present(session("viewer", "local", "layers"), false);
    expect([drew.layers, second]).toEqual([[true], ""]);
    await older!();
    expect(drew.layers).toEqual([true, false]);
    expect(offered()).toBe(true);
  });
  it("starts over the older way when a layer can't be made, and lets go of the first try", async () => {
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
  it("asks for layers as well, because only then does the session say whether it has them", async () => {
    const { asked, xr } = system(session());
    expect((await openSession(xr, "immersive-vr")).second).toBe("");
    expect(asked[0][1]!.optionalFeatures).toContain("layers");
    expect(asked[0][1]!.requiredFeatures).toBeUndefined();
  });
  it("asks again for less when that's refused, but never after a no from the person", async () => {
    const less = system(new DOMException("", "NotSupportedError"), session());
    expect((await openSession(less.xr, "immersive-ar")).second).toBe("plain");
    expect(less.asked[1]).toEqual(["immersive-ar", undefined]);
    const no = system(new DOMException("", "NotAllowedError"), session());
    await expect(openSession(no.xr, "immersive-ar")).rejects.toMatchObject({ name: "NotAllowedError" });
    expect(no.asked).toHaveLength(1);
  });
});

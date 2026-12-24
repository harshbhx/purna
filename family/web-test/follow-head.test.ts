// The camera behind "Turn with your head": what every way of not getting one is called, so that the page can say what to do about it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { followHead, NoCamera, type Trouble } from "@/lib/follow-head";
import { insideApp } from "@/lib/inside-app";

vi.mock("facefilter/dist/jeelizFaceFilter.moduleES6.js", () => ({ default: { create_new: () => ({ init: () => {}, destroy: async () => {} }) } }));

const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const INSTAGRAM = "Mozilla/5.0 (Linux; Android 14; SM-A145F Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.7499.34 Mobile Safari/537.36 Instagram 407.0.0.32.243 Android";
/** A browser whose camera answers like this, once for each time it's asked. */
function browser(ua: string, ...answers: string[]) {
  const ask = vi.fn(async () => { throw new DOMException("no", answers[Math.min(ask.mock.calls.length, answers.length) - 1]); });
  vi.stubGlobal("navigator", { userAgent: ua, mediaDevices: { getUserMedia: ask }, permissions: { query: async () => ({ state: permission }) } });
  return ask;
}
let permission = "denied";
const why = () => followHead(new AbortController().signal, () => {}).then(() => "none", (err: unknown) => (err as NoCamera).why);

describe("a camera that can't be had", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); permission = "denied"; });

  it.each<[string, string, Trouble]>([
    ["NotAllowedError", "denied", "denied"],                         // somebody said no: the browser won't ask again
    ["NotAllowedError", "prompt", "asked"],                          // the question was closed: it will
    ["NotFoundError", "prompt", "missing"],
    ["TypeError", "prompt", "failed"],
  ])("%s, with the permission at %s, is called %s", async (error, state, called) => {
    vi.stubGlobal("fetch", async () => new Response("{}"));
    permission = state;
    browser(CHROME, error);
    expect(await why()).toBe(called);
  });

  it("asks once more when another app seems to have it, because a slow phone lets go of it slowly", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}"));
    vi.useFakeTimers();
    const ask = browser(CHROME, "NotReadableError"), told = why();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await told).toBe("busy");
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("inside another app, says that and not that somebody blocked it", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}"));
    browser(INSTAGRAM, "NotAllowedError");
    expect(await why()).toBe("inside");
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/300.0]" });
    expect(await why()).toBe("inside");                              // there, the browser doesn't even know of cameras
  });

  it("takes no browser proper for one inside an app", () => {
    for (const ua of [CHROME, "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.36 Mobile/15E148 Safari/604.1", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:146.0) Gecko/20100101 Firefox/146.0", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15"]) expect(insideApp(ua), ua).toBe(false);
    expect(insideApp(INSTAGRAM)).toBe(true);
  });
});

// A phone held up to the table (components/purna/xr), when its camera doesn't tell it where it is: before a round, in the middle of
// one, or never. Chrome then goes on asking for pictures and gives no place for them. And one that's closed while it's still
// getting ready. On a phone that isn't there (scripts/cost/headset.ts); what the page around it does is in camera-fails.test.tsx.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { XrHandle, XrOptions, XrSet, XrStatus } from "@/components/purna/xr";
import { recordOf } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import { xrWords } from "@/lib/xr-words";
import { Renderer, time, wear, worn, xr } from "../scripts/cost/headset";

const stand = vi.hoisted(() => ({ in: null as (new () => object) | null }));
vi.mock("three", async (real) => ({ ...(await real<typeof import("three")>()), WebGLRenderer: class { constructor() { return new stand.in!(); } } }));

beforeAll(() => {
  Object.assign(navigator, { xr });
  const pen = new Proxy({ font: "" } as Record<string, unknown>, { get: (o, k) => (k === "measureText" ? (s: string) => ({ width: s.length * 0.5 * Number(/(\d+(?:\.\d+)?)px/.exec(String(o.font))?.[1] ?? 10) }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true; } });
  HTMLCanvasElement.prototype.getContext = (() => pen) as never;
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal("fetch", async () => { throw new Error("nobody answers"); });
});
beforeEach(() => { stand.in = Renderer; vi.spyOn(performance, "now").mockImplementation(time); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); });
afterEach(() => { handle?.end(); handle = null; vi.useRealTimers(); vi.restoreAllMocks(); });

let handle: XrHandle | null = null;
const w = xrWords("en", { lamps: "Lamps", flowers: "Daisies", cups: "Cups", apples: "Apples", biscuits: "Biscuits" }, true);
/** Opens the camera of a phone that finds a level place 60 cm down wherever it looks, unless it's `lost`. */
async function hold(o: { lost?: boolean; onOpen?: XrOptions["onOpen"] } = {}) {
  const is = { lost: !!o.lost }, level = { getPose: () => ({ transform: { matrix: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -0.4, -0.7, 1]) } }) };
  wear({ picture: { width: 1080, height: 2400 }, view: { left: 18, right: 18, up: 35, down: 35 }, down: 30, oneEye: true, held: true, finds: () => [level], blind: () => is.lost });
  const set: XrSet = { theme: "lamps", side: "L", large: false, bellVolume: "normal", dwell: false, hand: "either", learn: false, theirs: false, check: false, aloud: false }, kept: SessionJson[] = [], over: { rounds: number; cut: boolean }[] = [];
  let status: XrStatus | null = null, engine: PurnaEngine | null = null;
  const { startXr } = await import("@/components/purna/xr");
  handle = await startXr({
    mode: "immersive-ar", sounds: { bell: "", light: "", tick: "" }, lang: "en", words: () => w, set: () => set, change() {}, onOpen: o.onOpen,
    deal: () => (engine = new PurnaEngine({ seed: 4242, preset: "easy", drift: false, far: false, side: "L", hintDelayS: 6 })), keep: (e, at) => { kept.push(recordOf(e, at, `s${kept.length}`, "webxr")); return kept[kept.length - 1]; }, felt: () => kept[kept.length - 1],
    restDue: () => false, onStatus: (s) => { status = s; }, onEnd: (r) => { over.push(r); },
  });
  const h = worn(), pictures = (s: number) => { for (let i = 0; i < s * 24; i++) h.show(); };
  const says = (re: RegExp) => { for (let i = 0; i < 400; i++) { if (re.test(status?.caption ?? "")) return; h.show(); } throw new Error(`never said ${re}, but ${status?.caption}`); };
  const light = (n: number) => { const it = engine!.items("near").filter((i) => i.kind === "whole")[n]; h.press(it.x / 100, (it.sizeCm * 0.2 - 40) / 100, (it.u - 70) / 100); pictures(0.9); };
  return { h, is, pictures, says, light, kept, over, press: (id: string) => handle!.press(id), get now() { return status!; }, get engine() { return engine!; } };
}
const ids = (s: { now: XrStatus }) => s.now.pills.map((p) => p.id);

describe("a phone that doesn't know where it is", () => {
  it("is told how to help it, and a while later there's a way past the camera; once it knows, it asks for the table", async () => {
    const s = await hold({ lost: true });
    s.pictures(2);
    expect(s.now.caption, "no words yet for the second or two it always takes").toBe("");
    await vi.advanceTimersByTimeAsync(3100);
    expect([s.now.caption, s.now.detail, ids(s)]).toEqual(["Move the phone slowly from side to side.", "If the room is dark, turn on a light.", []]);
    await vi.advanceTimersByTimeAsync(9000);
    expect(s.now.pills).toEqual([{ id: "flat", label: "Play on this screen", main: true }]);
    s.is.lost = false;
    s.pictures(0.2);
    expect([s.now.caption, ids(s)]).toEqual(["Where’s your table?", []]);
  });
  it("says so without a single picture, too: a camera that never answers", async () => {
    const s = await hold({ lost: true });
    await vi.advanceTimersByTimeAsync(12_100);
    expect(ids(s)).toEqual(["flat"]);
  });
  it("says nothing of the kind when it finds itself at once", async () => {
    const s = await hold();
    s.pictures(0.2);
    await vi.advanceTimersByTimeAsync(13_000);
    s.pictures(0.2);
    expect([s.now.caption, ids(s)]).toEqual(["Where’s your table?", []]);
  });
  it("loses itself while the table is being found: the same help, and then the question again", async () => {
    const s = await hold();
    s.pictures(1);
    s.is.lost = true;
    s.pictures(2);
    expect(s.now.caption, "a moment is nothing").toBe("Where’s your table?");
    s.pictures(1.5);
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) { s.h.show(); seen.push(s.now.caption); }
    expect(new Set(seen), "and it doesn't flicker between two things to say").toEqual(new Set(["Move the phone slowly from side to side."]));
    expect(ids(s)).toEqual(["flat"]);
    s.is.lost = false;
    s.pictures(0.2);
    expect(s.now.caption).toBe("Where’s your table?");
  });
  it("loses itself in the middle of a round: the round waits, no bell rings, and nothing of the wait counts", async () => {
    const s = await hold();
    s.pictures(1); s.h.press(0, -0.4, -0.7); s.says(/today/); s.pictures(1); s.press("start"); s.says(/^Find/); s.pictures(1); s.light(0);
    expect(s.now.found).toBe(1);
    s.is.lost = true;
    s.pictures(2.5);
    expect(s.now.screen, "a moment is nothing").toBe("round");
    s.pictures(1);
    expect([s.now.screen, s.now.detail]).toEqual(["paused", "Move the phone slowly from side to side."]);
    s.pictures(60);
    s.is.lost = false;
    s.pictures(0.2);
    expect(s.now.screen, "it goes on when they say so").toBe("paused");
    s.press("on"); s.pictures(1); s.light(1);
    expect(s.now.found).toBe(2);
    s.press("finish");
    s.pictures(1);
    expect(s.kept[0].cues.hint1 + s.kept[0].cues.hint2, "bells that rang while nothing could be seen").toBe(0);
    expect(s.kept[0].durationS).toBeLessThan(12);
  });
});

describe("the camera has opened", () => {
  it("and the page may lay its words over it before there's anything to see, with a way to close it", async () => {
    const opened: { held: boolean; end: () => void }[] = [];
    const s = await hold({ onOpen: (x) => { expect(handle).toBeNull(); opened.push(x); } });
    expect(opened.map((x) => x.held)).toEqual([true]);
    opened[0].end();
    expect(s.over).toHaveLength(1);
    handle = null;
  });
  it("and is closed again while something in it never gets ready: whoever opened it hears of that", async () => {
    stand.in = class extends Renderer { constructor() { super(); this.xr.setSession = () => new Promise(() => {}); } };
    let end = () => {};
    const opening = hold({ onOpen: (x) => { end = x.end; } }), heard = expect(opening).rejects.toMatchObject({ name: "AbortError" });
    await vi.advanceTimersByTimeAsync(50);
    end();
    await heard;
  });
});

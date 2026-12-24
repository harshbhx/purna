// What a picture in a headset costs, counted without one (scripts/cost): a whole sitting, each shader run where the headset
// would run it. A Quest 2 draws 4.6 million points 72 times a second on a phone's chip from 2020, and a picture that
// stutters makes people feel sick, so this fails when a change makes the picture dearer again. `npm run cost` prints it all,
// and docs/03-ARCHITECTURE.md ("What a picture in a headset costs") says how rough it is.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Comfort, Preset, Theme } from "../../Assets/Scripts/Core/PurnaTypes";
import type { XrHandle, XrSet, XrStatus } from "@/components/purna/xr";
import { STRINGS } from "@/lib/i18n";
import type { Ask } from "@/lib/along";
import { ALONG } from "@/lib/along-text";
import { PLAY, sentenceOf, sentences } from "@/lib/play-text";
import { resultAloud } from "@/lib/spoken";
import { recordOf } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import { XR } from "@/lib/xr-text";
import type { Draw, Pass } from "../scripts/cost/chip";
import { shader } from "../scripts/cost/glsl";
import { Renderer, time, wear, worn, xr, type Kind } from "../scripts/cost/headset";

// The stand-in is itself made with three.js, so it can only take its place once both are there.
const stand = vi.hoisted(() => ({ in: null as (new () => object) | null }));
vi.mock("three", async (real) => ({ ...(await real<typeof import("three")>()), WebGLRenderer: class { constructor() { return new stand.in!(); } } }));

const QUEST_2: Kind = { picture: { width: 1440, height: 1584 }, view: { left: 48, right: 48, up: 48, down: 48 } };
const all = (d: Draw) => (d.points + d.beside) * (d.sums + d.hard) + d.corners * d.corner, pass = (p: Pass) => p.points * (p.sums + p.hard);

beforeAll(async () => {
  stand.in = Renderer;
  Object.assign(navigator, { xr });
  vi.spyOn(performance, "now").mockImplementation(time);
  // Letters that are about as wide as real ones.
  const pen = new Proxy({ font: "" } as Record<string, unknown>, { get: (o, k) => (k === "measureText" ? (s: string) => ({ width: s.length * 0.5 * Number(/(\d+(?:\.\d+)?)px/.exec(String(o.font))?.[1] ?? 10) }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true; } });
  HTMLCanvasElement.prototype.getContext = (() => pen) as never;
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal("createImageBitmap", async () => ({ width: 4, height: 4, close() {} }));
  vi.stubGlobal("Request", class { constructor(readonly url: string) {} });
  vi.stubGlobal("fetch", async (r: { url: string } | string) => { const url = typeof r === "string" ? r : r.url; if (!url.startsWith("/models/")) throw new Error(`nobody answers at ${url}`); return new Response(readFileSync(join(__dirname, "../web/public", url))); });
  const { fetchModels } = await import("@/components/purna/xr");
  await fetchModels();
});
afterEach(() => { handle?.end(); handle = null; });

let handle: XrHandle | null = null, status: XrStatus | null = null;
const t = PLAY.en, x = XR.en, none = { title: "", line: "", aloud: [], done: "" };
/** Starts a sitting, and goes on to the next screen by its buttons, or until it says something. */
async function sit(mode: "immersive-ar" | "immersive-vr", preset: Preset, theme: Theme = "lamps", kind = QUEST_2, check = false) {
  wear(kind);
  const set: XrSet = { theme, side: "L", large: false, bellVolume: "normal", dwell: false, hand: "either", learn: true, theirs: false, check, aloud: false };
  let kept: SessionJson | null = null, engine: PurnaEngine | null = null;
  const { startXr } = await import("@/components/purna/xr");
  handle = await startXr({
    mode, sounds: { bell: "", light: "", tick: "" }, lang: "en", set: () => set, change: (p) => { if (p.learned) set.learn = false; }, deal: () => (engine = new PurnaEngine({ seed: 4242, preset, drift: false, far: false, side: "L", theme, hintDelayS: 60 })), keep: (e, at) => (kept = recordOf(e, at, "test", "webxr")), felt: (c: Comfort) => (kept = { ...kept!, comfort: c }), restDue: () => false, onStatus: (s) => { status = s; }, onEnd: () => {},
    words: () => ({
      place: x.set, placeHow: x.setPinch, placePull: x.setPull, placeOutline: x.setOutline, placeOutlinePull: x.setOutlinePull, placeHold: x.setHold, placeRaise: x.setRaise, startHold: x.startHold, startRaise: x.startRaise, placeDown: x.setDown, move: x.move, seek: x.phone.seek, seekB: x.phone.seekB, flat: x.screen, below: x.below, choose: x.choose, theirs: x.theirs, start: x.go, check: none, miss: x.miss, left: t.left, right: t.right,
      names: { lamps: "Lamps", flowers: "Daisies", cups: "Cups", apples: "Apples", biscuits: "Biscuits" }, ended: t.ended, whole: x.whole, broken: x.broken, ok: x.ok, tryIt: () => x.tryPinch, find: t.h, how: () => x.pinch, bell: t.bell, bellAhead: t.bellAhead, light: t.light, paused: t.paused, on: t.on, end: x.end, dark: x.dark, feel: t.feelH, good: x.good, tired: t.tired, dizzy: t.dizzy, stop: x.stop, stopB: x.stopB, dizzyB: t.dizzyB,
      result: (s) => sentenceOf(t, s), resultAloud: (s) => resultAloud(t, s), count: STRINGS.en.ofN, again: t.again, done: x.enough, thanks: x.thanks, rest: x.rest, raise: x.raise, rise: x.rise, riseB: x.riseB, along: ALONG.en, test: {} as never,
    }),
  });
  const h = worn(), wait = (s: number) => { for (let i = 0; i < s * 24; i++) h.show(); };
  const says = (re: RegExp) => { for (let i = 0; i < 400; i++) { if (re.test(status?.caption ?? "")) return; h.show(); } throw new Error(`never said ${re}, but ${status?.caption}`); };
  /** What this picture costs, on average for each of its points: sums, hard ones too, with everything besides the picture shared out over it. */
  const cost = () => { h.show(1 / 72, true); const points = kind.picture.width * kind.picture.height; return { a: h.draws.reduce((s, d) => s + all(d), 0) / points, besides: h.passes.reduce((s, p) => s + pass(p), 0) / points / (kind.oneEye ? 1 : 2), calls: h.calls, draws: h.draws, passes: h.passes, triangles: h.info.render.triangles }; };
  /** Lights so many more lamps by pressing them, one after the other, and waits until the last has settled unless it's told not to. */
  const light = (n: number, settle = true) => { const whole = engine!.items("near").filter((i) => i.kind === "whole"), from = status!.found; for (const it of whole.slice(from, from + n)) { h.press(it.x / 100, (it.sizeCm * 0.2 - 30) / 100, (it.u - 65) / 100); wait(settle ? 1.1 : 0.05); } };
  /** The rule is tried before a round: the whole one lights, and then there's a button to go on. */
  const tried = () => { wait(1.5); h.press(0.17, -0.27, -0.65); for (let i = 0; i < 100 && !status!.pills.length; i++) h.show(); handle!.press("ok"); says(/^Find/); };
  return { h, wait, says, cost, light, tried, press: (id: string) => handle!.press(id) };
}
type Cost = ReturnType<Awaited<ReturnType<typeof sit>>["cost"]>;
/** The most sums a point may cost, on average over the picture: about what three.js's standard material costs, and that filled a
 *  real Quest 2's view 70 times a second and no more. `besides`: the small pictures of the light, shared out over the points.
 *  Draws are for both eyes; the browser tests hold them, and the triangles, to Meta's advice (e2e/xr.spec.ts). */
const MOST = { evening: 130, own: 80, besides: 25, draws: 36 };
const table: string[] = [];
function note(name: string, c: Cost, most: number) {
  const size = QUEST_2.picture.width * QUEST_2.picture.height, line = (what: string, share: number, a: number, x: { sums: number; hard: number; reads: number }) => `    ${what.padEnd(26)} ${(100 * share).toFixed(1).padStart(5)}% of the points, ${Math.round(x.sums)} sums, ${Math.round(x.hard)} hard ones, ${x.reads.toFixed(1)} pictures read: ${(a / size).toFixed(1)}`;
  table.push(`${name.padEnd(46)} ${c.a.toFixed(0).padStart(4)} a point, ${c.besides.toFixed(0).padStart(3)} besides, ${c.calls} draws, ${Math.round(c.triangles / 1000)},000 triangles`);
  if (process.env.COST === "all") table.push(...c.draws.filter((d) => all(d) > 0).map((d) => line(d.name, (d.points + d.beside) / size, all(d), d)), ...c.passes.map((p) => line(`besides: ${p.name}`, p.points / size, pass(p) / 2, p)));
  expect(c.a, name).toBeLessThan(most);
  expect(c.besides, `${name}, besides the picture`).toBeLessThan(MOST.besides);
  return c;
}
const print = (s: Awaited<ReturnType<typeof sit>>) => { expect(s.h.most.calls, s.h.most.of).toBeLessThanOrEqual(MOST.draws); console.log(`${table.splice(0).join("\n")}\n  the most draws at any moment: ${s.h.most.calls}`); };

describe("the counter", () => {
  const costs = (lines: string, given = {}) => { const s = shader(`in vec3 v; uniform vec3 u; uniform int uN; out vec4 o; ${lines}`); expect(s.run({ v: [1, 2, 3], u: [2, 2, 2], uN: 5, ...given })).not.toBeNull(); return [s.work.sums, s.work.hard, s.work.reads]; };
  it("takes a product and the sum it goes into for one step, and what's the same for a whole draw for nothing", () => {
    expect(costs("void main(){ o = vec4(v * u + 1., 1.); }")).toEqual([3, 0, 0]);
    expect(costs("void main(){ o = vec4(v + normalize(u) * 3., 1.); }")).toEqual([3, 0, 0]);
    expect(costs("void main(){ o = vec4(normalize(v), 1. / v.x); }")).toEqual([6, 2, 0]);
  });
  it("goes round a loop as often as the shader does", () => {
    const loop = "void main(){ float s = 0.; for (int i = 0; i < 24; i++) { if (i >= uN) break; s += v.x * v.y; } o = vec4(s); }", [none] = costs(loop, { uN: 0 }), [five] = costs(loop), [ten] = costs(loop, { uN: 10 });
    expect(ten - five).toBe(five - none);
    expect(five - none).toBeGreaterThanOrEqual(5);
  });
  it("gives the colour the shader would", () => {
    expect(shader("float f(vec2 p){ return dot(p, p); } in vec2 v; out vec4 o; void main(){ vec3 c = vec3(v, f(v)); c.xy *= 2.; if (c.z > 4.) c = mix(c, vec3(1.), 0.5); o = vec4(c.zyx, smoothstep(0., 2., v.x)); }").run({ v: [1, 2] })!.o).toEqual([3, 2.5, 1.5, 0.5]);
    expect(shader("out vec4 o; void main(){ mat3 m = mat3(1., 2., 3., 4., 5., 6., 7., 8., 9.); o = vec4(transpose(m) * vec3(1., 0., 0.), 1.); }").run({})!.o, "a matrix turned over").toEqual([1, 4, 7, 1]);
  });
});

describe("a picture in a Quest 2", () => {
  it("costs no more with every lamp lit than it can draw, on the fullest table in the evening room", async () => {
    const s = await sit("immersive-vr", "dense");
    s.says(/today/); s.press("start"); s.says(/whole ones/); s.tried(); s.wait(9);
    const dark = note("evening room, 40 lamps, none lit", s.cost(), MOST.evening);
    s.light(18); s.light(1, false);
    note("evening room, 40 lamps, the 19th catching", s.cost(), MOST.evening);
    s.wait(1.5);
    const lit = note("evening room, 40 lamps, 19 lit", s.cost(), MOST.evening);
    expect(lit.a + lit.besides, "a round mustn't get dearer with every lamp that's found").toBeLessThan((dark.a + dark.besides) * 1.4);
    s.h.hold(); s.press("finish"); s.says(/feel/); s.wait(1);
    note("evening room, how it felt", s.cost(), MOST.evening);
    print(s);
  }, 120_000);
  it("costs no more while choosing, learning the rule and watching the flower grow", async () => {
    const s = await sit("immersive-vr", "easy");
    s.says(/today/); s.wait(3); note("evening room, choosing", s.cost(), MOST.evening);
    s.press("start"); s.says(/whole ones/); s.wait(1.5); note("evening room, the rule", s.cost(), MOST.evening);
    s.tried(); s.wait(9); s.light(4); note("evening room, 16 lamps, 4 lit", s.cost(), MOST.evening);
    s.press("finish"); s.says(/feel/); s.wait(1); s.press("fine"); s.says(/You found/); s.wait(2); note("evening room, the flower", s.cost(), MOST.evening);
    print(s);
  }, 120_000);
  it("costs less on the person's own table", async () => {
    const s = await sit("immersive-ar", "easy");
    s.says(/table/); s.wait(1); note("their own table, finding it", s.cost(), 20);
    s.h.press(0, -0.3, -0.65); s.says(/today/); s.wait(3); note("their own table, choosing", s.cost(), MOST.own);
    s.press("start"); s.says(/whole ones/); s.tried(); s.wait(9); s.light(7); note("their own table, 16 lamps, 7 lit", s.cost(), MOST.own);
    s.press("finish"); s.says(/feel/); s.wait(1); note("their own table, how it felt", s.cost(), MOST.own);
    s.press("fine"); s.says(/You found/); s.wait(2); note("their own table, the flower", s.cost(), MOST.own);
    print(s);
    // The models' pictures stay with the page, and each has to be let go of, or it keeps the renderer it was drawn with.
    const gone: string[] = [], { modelOf } = await import("@/components/purna/xr/models");
    for (const k of ["lamps", "flowers", "cups", "apples", "biscuits", "mat"] as const) for (const p of ["base", "relief", "rough"] as const) modelOf(k)![p].addEventListener("dispose", () => gone.push(`${k} ${p}`));
    handle!.end();
    await Promise.resolve();
    expect(gone).toHaveLength(18);
  }, 120_000);
  it("says that a round is over before it asks how it felt, when the time was up", async () => {
    const s = await sit("immersive-ar", "easy"), heard: string[] = [];
    s.h.press(0, -0.3, -0.65); s.says(/today/); s.wait(3); s.press("start"); s.says(/whole ones/); s.tried(); s.light(2);
    for (let i = 0; i < 200 * 24 && !/feel/.test(status!.caption); i++) { s.h.show(); if (status!.caption && status!.caption !== heard[heard.length - 1]) heard.push(status!.caption); }
    expect(heard.slice(-2)).toEqual([PLAY.en.ended, PLAY.en.feelH]);
    expect(status!.pills.map((p) => p.id)).toEqual(["fine", "tired", "dizzy"]);
  });
  it("after “Dizzy” says when to call for help, a sentence at a time, and closes only once all of it can have been read", async () => {
    const s = await sit("immersive-ar", "easy"), heard: [words: string, seconds: number][] = [];
    s.h.press(0, -0.3, -0.65); s.says(/today/); s.wait(3); s.press("start"); s.says(/whole ones/); s.tried(); s.light(2); s.press("finish"); s.says(/feel/); s.wait(1); s.press("dizzy");
    for (let i = 0; i < 120 * 24 && status!.screen === "dizzy"; i++) { const now = [status!.caption, status!.detail].filter(Boolean).join(" "); if (now !== heard[heard.length - 1]?.[0]) heard.push([now, 0]); heard[heard.length - 1][1] += 1 / 24; s.h.show(); }
    expect(heard.map(([words]) => words)).toEqual([`${XR.en.stop} ${XR.en.stopB}`, ...sentences(PLAY.en.dizzyB)]);
    expect(heard.map(([words]) => words).join(" ")).toContain("call your local emergency number now");
    for (const [words, seconds] of heard) expect(seconds, words).toBeGreaterThan(words.split(" ").length / 2);
    expect(status!.screen).toBe("done");
  });
});

describe("a sitting that somebody watches", () => {
  for (const check of [false, true]) it(`isn't ended by somebody who watches along, ${check ? "paused or not, when it's a check" : "except from a pause"}`, async () => {
    const s = await sit("immersive-ar", "easy", "lamps", QUEST_2, check), did = ALONG.en.did, ask = (a: Ask) => { handle!.ask(a); s.wait(0.2); return status!.screen; };
    s.h.press(0, -0.3, -0.65);
    for (let i = 0; i < 400 && status?.screen !== "choose"; i++) s.h.show();        // the table is set, however long that takes
    s.wait(4); s.press("start"); s.says(/whole ones/); s.tried();
    expect(ask("finish")).toBe("round");
    expect(ask("pause")).toBe("paused");
    expect(ask("go")).toBe("round");
    expect(ask("finish")).toBe("round");
    ask("pause");
    if (check) { expect(ask("finish")).toBe("paused"); s.press("finish"); s.says(/feel/); }        // whoever wears it still can
    else { expect(ask("finish")).toBe("feel"); expect(status!.caption).toBe(did.finish); }
  });
});

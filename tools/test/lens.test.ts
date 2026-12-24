// The Lens's own scripts, run in Node against a stand-in for Lens Studio (tools/lens/studio.ts). It proves they start, that the
// whole loop works for every choice, and that nothing is used after it's gone. It says nothing about how it looks or feels: only
// Lens Studio and the glasses can.
import { beforeAll, describe, expect, it } from "vitest";
import { Meant } from "../../Assets/Scripts/Core/Aim";
import { FakeMaterial, FakeObject, hands, Interactable, studio } from "../lens/studio";
import { around, framed, gap } from "../lens/view";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const G = globalThis as Any;
const script = (name: string): Promise<Any> => import(/* @vite-ignore */ new URL("../../Assets/Scripts/" + name + ".ts", import.meta.url).href);
let PurnaController: Any, PurnaSelfTest: Any, DemoDirector: Any, THEMES: string[], SAY: Any, THINGS: Any, kit: Any;
beforeAll(async () => {
  ({ PurnaController } = await script("PurnaController"));
  ({ PurnaSelfTest } = await script("Debug/PurnaSelfTest"));
  ({ DemoDirector } = await script("DemoDirector"));
  ({ THEMES } = await script("Core/PurnaTypes"));
  ({ SAY, THINGS } = await script("Things"));
  kit = await script("Kit");
}, 60_000);

const V = (x: number, y: number, z: number) => new G.vec3(x, y, z);
const object = (name: string) => { const o = new FakeObject(name); o.setParent(null); return o; };
/** The Lens as the scene has it: a camera at the eyes, the table's stand-in 70 cm ahead, and the controller with its inputs. */
function lens(inputs: Any = {}, store: { [k: string]: string } = {}, below = 37) {
  studio.reset();
  for (const k of Object.keys(store)) studio.store["purna." + k] = store[k];
  const cam = object("Camera Object"), table = object("PreviewTable (stand-in)"), home = object("Purna");
  cam.createComponent("Component.Camera");
  table.getTransform().setLocalPosition(V(0, -below - 1, -70)); // its slab is 2 cm thick
  table.createComponent("Component.RenderMeshVisual").mainMaterial = new FakeMaterial("TableTop");
  const c: Any = new PurnaController(home);
  Object.assign(c, { camera: cam, table, diyaMaterial: new FakeMaterial("DiyaBody"), lightSound: { name: "light" }, tickSound: { name: "tick" }, bellSound: { name: "bell" } }, inputs);
  home.parts.push(c);
  c.onAwake();
  return { c, cam, table, home };
}
const nap = () => new Promise((r) => setImmediate(r));
/** Runs until something is true, letting the pretend network answer in between. */
async function until(what: () => boolean, seconds = 20) {
  const end = studio.t + seconds;
  while (!what() && studio.t < end) { studio.frame(); if (Math.random() < 0.2) await nap(); }
  return what();
}
const flat = (s: string) => s.replace(/\n/g, " ");
/** Pinches a button the way the kit tells it to. */
function pinch(name: string) {
  let found: FakeObject | null = null;
  studio.walk((o) => { if (o.name === name && o.shown) found = o; });
  if (!found) throw new Error("no " + name);
  const it: Any = (found as FakeObject).parts.find((p) => p instanceof Interactable);
  it.onHoverEnter.fire({}); studio.run(0.2); it.onTriggerStart.fire({ interactor: { inputType: 2 } }); studio.run(0.4); if (!(found as FakeObject).destroyed) it.onHoverExit.fire({});
}

describe("the Lens's own self-test", () => {
  it("passes against the stand-in", async () => {
    const { c, cam } = lens({ showIntro: false });
    const dbg = object("Debug"), t: Any = new PurnaSelfTest(dbg);
    Object.assign(t, { controller: c, camera: cam });
    dbg.parts.push(t);
    t.onAwake();
    studio.fire("OnStartEvent");
    expect(await until(() => studio.log.some((l) => l.includes("[SelfTest] DONE")), 400)).toBe(true);
    expect(studio.log.filter((l) => l.includes("[SelfTest] FAIL"))).toEqual([]);
    expect(studio.log.filter((l) => l.includes("[SelfTest] PASS")).length).toBeGreaterThan(50);
  }, 60_000);
});

describe("the whole loop, with pinches", () => {
  for (const side of ["L", "R"] as const) for (const theme of ["lamps", "flowers", "cups", "apples", "biscuits"]) it(`${theme}, the ${side === "L" ? "left" : "right"} side`, async () => {
    const { c } = lens({}, { side });
    studio.fire("OnStartEvent");
    studio.run(4);
    expect(c.getState().title).toBe(SAY.place);
    pinch("Wall"); // a pinch anywhere places the table
    expect(await until(() => c.getState().screen === "choose")).toBe(true);
    studio.run(1);
    if (theme !== "lamps") pinch("Thing " + (9100 + THEMES.indexOf(theme)) + " (" + theme + ", whole)");
    studio.run(0.6);
    expect(c.getState().theme).toBe(theme);
    // The main button is on the side they notice.
    const at = (label: string) => c.buttonWorld(label).x;
    if (side === "L") expect(at(SAY.start)).toBeGreaterThan(at(SAY.side("L"))); else expect(at(SAY.start)).toBeLessThan(at(SAY.side("R")));
    pinch("Button " + SAY.start);
    expect(await until(() => c.getState().screen === "learn")).toBe(true);
    studio.run(1);
    expect(c.press(SAY.gotIt)).toBe(false); // the words first; the button comes last
    studio.run(1.5);
    pinch("Button " + SAY.gotIt);
    expect(await until(() => c.getState().screen === "round")).toBe(true);
    studio.run(1);
    const s = c.getState(), whole = s.items.filter((i: Any) => i.kind === "whole");
    expect(s.cueSide).toBe(side);
    expect(s.items).toHaveLength(16);
    // Every whole one, one after another, by hand; and a broken one on the way.
    pinch("Thing " + s.items.find((i: Any) => i.kind === "chipped").id + " (" + theme + ", " + (s.items.find((i: Any) => i.kind === "chipped").chip === "L" ? "brokenL" : "brokenR") + ")");
    for (const i of whole) pinch("Thing " + i.id + " (" + theme + ", whole)");
    expect(await until(() => c.getState().screen === "feel")).toBe(true);
    studio.run(1);
    pinch("Button " + SAY.good);
    expect(await until(() => c.getState().flowerOpen)).toBe(true);
    studio.run(2);
    const f = c.getState();
    expect([f.petals, f.petalsLit]).toEqual([8, 8]);
    expect(f.counts).toEqual(["4 of 4", "4 of 4"]);
    expect(flat(f.title)).toContain("all 8 " + (theme === "flowers" ? "" : theme === "biscuits" ? "biscuits" : theme));
    expect(f.session.settings.theme).toBe(theme);
    expect(f.session.settings.side).toBe(side);
    pinch("Button " + SAY.again);
    expect(await until(() => c.getState().screen === "choose")).toBe(true);
    expect(c.getState().theme).toBe(theme);
    expect(studio.log.filter((l) => !l.startsWith("PURNA_SESSION") && /error|couldn't|didn't/i.test(l))).toEqual([]);
  }, 30_000);
});

const walkTo = async (c: Any, where: "choose" | "round") => {
  studio.fire("OnStartEvent");
  studio.run(1);
  c.fixPlace(false);
  await until(() => c.getState().screen === "choose");
  studio.run(1);
  if (where === "choose") return;
  c.press(SAY.start);
  await until(() => c.getState().screen !== "choose");
  if (c.getState().screen === "learn") { studio.run(2.5); c.press(SAY.gotIt); }
  await until(() => c.getState().screen === "round");
};
const finish = async (c: Any, right: number, left: number) => {
  const whole = c.getState().items.filter((i: Any) => i.kind === "whole"), of = (s: string) => whole.filter((i: Any) => i.side === s);
  for (const i of of("R").slice(0, right).concat(of("L").slice(0, left))) { c.pinchItem(i.id); studio.run(0.5); }
  c.finishTask();
  await until(() => c.getState().screen === "feel");
  studio.run(1);
};

describe("what the glasses remember and are told", () => {
  it("remembers the choice, the side and how the last rounds went, and the rule is shown once", async () => {
    const { c } = lens();
    await walkTo(c, "choose");
    c.chooseThing("apples");
    c.press(SAY.side("L"));
    studio.run(1);
    c.press(SAY.start);
    await until(() => c.getState().screen === "learn");
    studio.run(2.5);
    c.press(SAY.gotIt);
    await until(() => c.getState().screen === "round");
    await finish(c, 4, 4);
    c.press(SAY.good);
    studio.run(1);
    const store = { ...studio.store };
    expect(store["purna.theme"]).toBe("apples");
    expect(store["purna.side"]).toBe("R");
    expect(JSON.parse(store["purna.rounds"])).toHaveLength(1);
    const again = lens({}, Object.fromEntries(Object.entries(store).map(([k, v]) => [k.slice(6), v])));
    await walkTo(again.c, "choose");
    expect(again.c.getState().theme).toBe("apples");
    expect(again.c.getState().buttons).toContain(SAY.side("R"));
    again.c.press(SAY.start);
    await until(() => again.c.getState().screen !== "choose");
    expect(again.c.getState().screen).toBe("round");
  });

  it("opens with nonsense in its store, and with no store at all", async () => {
    const { c } = lens({}, { theme: "../x", side: "?", rounds: "{not json", learned: "maybe" });
    await walkTo(c, "choose");
    expect(c.getState().theme).toBe("lamps");
    const real = G.persistentStorageSystem;
    G.persistentStorageSystem = { get store() { throw new Error("no storage"); } };
    try {
      const l = lens();
      await walkTo(l.c, "round");
      expect(l.c.getState().screen).toBe("round");
    } finally { G.persistentStorageSystem = real; }
  });

  it("asks nobody anything until a round has been sent from these glasses", async () => {
    const { c } = lens();
    const asked: string[] = [];
    studio.answer = (url) => { asked.push(url); return { status: 200, body: {} }; };
    await walkTo(c, "round");
    await finish(c, 2, 2);
    expect(asked).toEqual([]);
  });

  it("plays the round their therapist chose, once", async () => {
    const { c } = lens({}, { side: "L", learned: "yes", sent: "yes" });
    const asked: string[] = [];
    studio.answer = (url) => { asked.push(url); return { status: 200, body: { plan: { preset: "hard", side: "R", hintDelayS: 10, cueMode: "sound", feedback: "simple" } } }; };
    studio.fire("OnStartEvent");
    await until(() => c.plan !== null);
    expect(asked[0]).toMatch(/\/api\/v1\/devices\/[0-9a-f]{32}\/next$/);
    c.fixPlace(false);
    await until(() => c.getState().screen === "choose");
    studio.run(1);
    expect(flat(c.getState().title)).toBe(SAY.therapist);
    expect(c.getState().buttons).toEqual([SAY.start]);
    c.press(SAY.start);
    await until(() => c.getState().screen === "round");
    const s = c.engine.settings;
    expect([s.preset, s.side, s.cueMode, s.feedback, s.hintDelayS]).toEqual(["hard", "R", "sound", "simple", 10]);
    expect(c.plan).toBeNull();
  });

  it("plays what their therapist set for every round, after the one for the next; and its own again once a round made them dizzy, until it's set anew", async () => {
    const at = "2026-12-20T10:00:00.000Z", every: Any = { preset: "hard", side: "R", hintDelayS: 10, cueMode: "light", stands: true, setAt: at };
    let said: Any = { plan: { preset: "standard", side: "R", hintDelayS: 4, setAt: at }, standing: every };
    /** Opens the Lens, as on another day: only what the glasses have kept is still there. */
    const open = async (store: { [k: string]: string }) => {
      const { c } = lens({}, store);
      studio.answer = () => ({ status: 200, body: said });
      studio.fire("OnStartEvent");
      await until(() => studio.log.some((l) => l.includes("the therapist chose")), 3);
      c.fixPlace(false);
      await until(() => c.getState().screen === "choose");
      return c;
    };
    /** One round, and how it felt; then the next one, unless it ended in rest. */
    const play = async (c: Any, feel: string) => {
      studio.run(1);
      const title = flat(c.getState().title);
      c.press(SAY.start);
      await until(() => c.getState().screen === "round");
      const s = c.engine.settings;
      await finish(c, 2, 2);
      c.press(feel);
      if (feel !== SAY.dizzy) { await until(() => c.getState().flowerOpen); studio.run(2); c.press(SAY.again); await until(() => c.getState().screen === "choose"); } else await until(() => c.getState().screen === "rest");
      return [title === SAY.therapist, s.preset, s.hintDelayS, s.side];
    };
    const kept = () => Object.fromEntries(Object.entries(studio.store as { [k: string]: string }).map(([k, v]) => [k.replace("purna.", ""), v]));
    let c = await open({ side: "L", learned: "yes", sent: "yes" });
    expect(await play(c, SAY.good)).toEqual([true, "standard", 4, "R"]);
    expect(await play(c, SAY.good)).toEqual([true, "hard", 10, "R"]);
    expect(await play(c, SAY.good)).toEqual([true, "hard", 10, "R"]);
    expect(await play(c, SAY.dizzy)).toEqual([true, "hard", 10, "R"]);
    // Nobody has sent that round, so the server still gives the same answer.
    said = { plan: every, standing: every };
    c = await open(kept());
    expect((await play(c, SAY.good)).slice(0, 3)).toEqual([false, "easy", 6]);
    const anew = { ...every, setAt: "2026-12-21T10:00:00.000Z" };
    said = { plan: anew, standing: anew };
    c = await open({ ...kept(), unwell: "0" });                                // set again since, and a day has passed
    expect(await play(c, SAY.good)).toEqual([true, "hard", 10, "R"]);
    said = { plan: null, standing: { ...anew, setAt: "2026-12-22T10:00:00.000Z", aside: true } };
    c = await open({ ...kept(), unwell: "0" });
    expect((await play(c, SAY.good))[0]).toBe(false);
  });

  it("isn't harder for a day after a tired round than it would be by itself", async () => {
    const easy = { preset: "easy", hintDelayS: 6, leftHits: 2, leftTotal: 4, rightHits: 4, rightTotal: 4, hints: 1, side: "R", comfort: "tired" }, every = { preset: "hard", side: "R", hintDelayS: 10, stands: true, setAt: "2026-12-20T10:00:00.000Z" };
    for (const [unwell, preset] of [[Date.now() - 3_600_000, "easy"], [Date.now() - 25 * 3_600_000, "hard"]] as const) {
      const { c } = lens({}, { side: "L", learned: "yes", sent: "yes", unwell: String(unwell), rounds: JSON.stringify([easy]) });
      studio.answer = () => ({ status: 200, body: { plan: every, standing: every } });
      studio.fire("OnStartEvent");
      await until(() => c.every !== null);
      await walkTo(c, "round");
      expect([c.engine.settings.preset, c.engine.settings.side]).toEqual([preset, "R"]);
    }
  });

  it("keeps a press on Start when the therapist's choice arrives just as the button goes in", async () => {
    const every = { preset: "hard", side: "R", hintDelayS: 10, stands: true, setAt: "2026-12-20T10:00:00.000Z" };
    const { c } = lens({}, { side: "L", learned: "yes", sent: "yes" });
    studio.answer = () => ({ status: 200, body: { plan: every, standing: every } });
    studio.fire("OnStartEvent");
    studio.run(1);                                                            // frames alone: the network answers only in a nap
    c.fixPlace(false);
    studio.run(3);
    expect([c.getState().screen, c.every]).toEqual(["choose", null]);
    expect(c.press(SAY.start)).toBe(true);
    for (let i = 0; i < 50 && !c.every; i++) await nap();
    expect(c.every).not.toBeNull();
    studio.run(1);
    expect(c.getState().screen).toBe("round");
    expect([c.engine.settings.preset, c.engine.settings.side]).toEqual(["hard", "R"]);
  });

  it("plays the check their therapist asked for: lamps, the rule again, the next of the four tables, no hints; then their own things are back", async () => {
    const { c } = lens({}, { side: "L", theme: "cups", learned: "yes", sent: "yes", check: "B" });
    let plan: Any = { preset: "dense", side: "R", hintDelayS: 6, check: true };
    studio.answer = () => ({ status: 200, body: { plan } });
    studio.fire("OnStartEvent");
    await until(() => c.plan !== null);
    plan = null;
    c.fixPlace(false);
    await until(() => c.getState().screen === "choose");
    studio.run(1);
    expect([flat(c.getState().title), flat(c.getState().line)]).toEqual([SAY.check, SAY.checkHow]);
    expect(c.getState().buttons).toEqual([SAY.start]);
    c.press(SAY.start);
    await until(() => c.getState().screen === "learn");                      // shown again, though these glasses have seen it
    studio.run(2.5);
    c.press(SAY.gotIt);
    await until(() => c.getState().screen === "round");
    const s = c.engine.settings;
    expect([s.check, s.preset, s.side, s.theme]).toEqual(["C", "dense", "R", "lamps"]);
    expect(c.getState().items).toHaveLength(40);
    studio.run(30);                                                          // a long quiet while, and nothing rings
    expect([c.getState().hint1Count, c.getState().bellCount]).toEqual([0, 0]);
    await finish(c, 3, 10);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    expect(c.getState().session.settings.check).toBe("C");
    expect(studio.store["purna.check"]).toBe("C");
    c.press(SAY.again);
    await until(() => c.getState().screen === "choose");
    studio.run(1);
    expect(flat(c.getState().title)).toBe(SAY.choose);
    expect(c.getState().theme).toBe("cups");
  });
});

describe("the end of a sitting", () => {
  it("sends nothing until Send to family is pressed, then every round of the sitting, and shows the code", async () => {
    const { c } = lens({}, { learned: "yes" });
    const sent: Any[] = [];
    studio.answer = (url, body) => { if (body) sent.push(body); return body ? { status: 201, body: { pairCode: "7K3 P9W" } } : { status: 404, body: {} }; };
    await walkTo(c, "round");
    await finish(c, 3, 1);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    c.press(SAY.again);
    await until(() => c.getState().screen === "choose");
    studio.run(1);
    c.press(SAY.start);
    await until(() => c.getState().screen === "round");
    await finish(c, 4, 2);
    c.press(SAY.tired);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    c.press(SAY.done);
    studio.run(1);
    expect(c.getState().screen).toBe("bye");
    expect(sent).toHaveLength(0);
    c.press(SAY.send);
    expect(await until(() => c.getState().sendStatus === "pair")).toBe(true);
    expect(sent.map((b) => b.session.comfort)).toEqual(["fine", "tired"]);
    expect(sent.every((b) => /^[0-9a-f]{32}$/.test(b.deviceId) && b.session.schema === "purna.session.v1")).toBe(true);
    expect(studio.store["purna.sent"]).toBe("yes");
    expect(c.getState().title).toBe("7K3 P9W");
    expect(c.getState().buttons).toEqual([SAY.back]);
  });

  it("says it's kept when the network is down, and can be tried again", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    await finish(c, 2, 2);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    c.press(SAY.done);
    studio.run(1);
    c.press(SAY.send);
    expect(await until(() => c.getState().sendStatus === "failed")).toBe(true);
    expect(flat(c.getState().line)).toBe(SAY.failed);
    studio.answer = () => ({ status: 200, body: {} });
    studio.run(1);
    c.press(SAY.send);
    expect(await until(() => c.getState().sendStatus === "sent")).toBe(true);
  });

  it("Dizzy: rest first, no flower and nothing to press", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    await finish(c, 2, 0);
    c.press(SAY.dizzy);
    studio.run(5);
    const s = c.getState();
    expect([s.screen, s.buttons.length, s.petals]).toEqual(["rest", 0, 0]);
    expect(s.session.comfort).toBe("dizzy");
  });
});

describe("the round", () => {
  it("waits when the glasses are put down, and says every bell in words", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    studio.run(5);
    expect(await until(() => c.getState().hint1Count === 1, 12)).toBe(true);
    expect(c.getState().passing).toBe(SAY.bell("L"));
    studio.t += 60; // no frames for a minute
    studio.frame();
    expect(c.getState().screen).toBe("paused");
    studio.run(1);
    c.press(SAY.on);
    studio.run(0.5);
    expect(c.getState().screen).toBe("round");
    expect(c.engine.activeSeconds(c.now())).toBeLessThan(30);
  });

  it("asks for a hand it can't see, waits for it, and lets a look take its place when it doesn't come", async () => {
    const { c } = lens({}, { learned: "yes" });
    hands.right = true;
    await walkTo(c, "choose");
    c.start({ hintDelayS: 60, adaptiveDelay: false });                                       // no hint to talk over it
    studio.run(2);
    // A hand that rests in the lap is out of sight too: nothing for a while, and then they're asked.
    hands.right = false;
    studio.run(9);
    expect(c.getState().passing).toBe("");
    expect(await until(() => c.getState().passing === SAY.lift, 3)).toBe(true);
    const at = c.engine.activeSeconds(c.now());
    studio.run(4);
    expect(c.engine.activeSeconds(c.now())).toBeCloseTo(at, 5);
    hands.left = true;                                                                       // either one will do
    studio.run(0.5);
    expect(c.getState().passing).toBe("");
    hands.left = false;
    expect(await until(() => c.getState().passing === SAY.lookInstead, 25)).toBe(true);
    const whole = c.views.filter((v: Any) => v.item.kind === "whole"), aim = (v: Any) => { const t = v.target(); c.lookOverride = V(t.x, t.y, t.z).normalize(); };
    aim(whole[0]);
    studio.run(2.2);
    expect(c.getState().litIds).toEqual([whole[0].item.id]);
    // A hand is back, and has pinched one: from there on a look is only a look.
    hands.right = true;
    c.lookOverride = null;
    studio.run(0.5);
    c.pinchItem(whole[1].item.id, "R");
    aim(whole[2]);
    studio.run(3);
    expect(c.getState().litIds).toEqual([whole[0].item.id, whole[1].item.id]);
    c.finishTask();
    const s = c.engine.report("2026-12-24T00:00:00Z", "s_x");
    expect(s.hand.asked).toBe(2);
    expect(s.hand.waitedS).toBeGreaterThan(11.5);
    expect(s.hand.waitedS).toBeLessThan(13.5);
  });

  it("asks nobody for a hand it has never seen: in the Preview the mouse is all there is", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    for (let i = 0; i < 40; i++) { studio.run(1); expect(c.getState().passing).not.toBe(SAY.lift); }
  });

  it("answers a broken one with something to see as well as a tick: it dims, and comes back", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    studio.run(1.5);
    const broken = c.getState().items.find((i: Any) => i.kind === "chipped"), view = c.views.find((v: Any) => v.item.id === broken.id), light = () => view.body.mainMaterial.mainPass.baseColor.x;
    expect(light()).toBe(1);
    expect(c.pinchItem(broken.id)).toBe("chipped");
    studio.run(0.3);
    expect(light()).toBeLessThan(0.65);
    studio.run(0.6);
    expect(light()).toBe(1);
    expect(c.getState().litIds).toEqual([]);
  });

  it("lights the one a hand is aimed at, and not the nearer one its ray meets first", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    studio.run(1.5);
    // From a hand in the lap: a whole one, and something nearer that its ray brushes on the way.
    const hand = V(16, -30, -22), rule = new Meant();
    let aimed: Any = null, met: Any = null, way: Any = null;
    for (const v of c.views) {
      if (v.item.kind !== "whole" || aimed) continue;
      const to = v.target(), d = V(to.x, to.y, to.z).sub(hand).normalize(), far = V(to.x, to.y, to.z).sub(hand).length;
      for (const n of c.views) { const b = n.target(); rule.again(); rule.try("n", hand, d, b.x, b.y, b.z, b.halfW); if (n !== v && rule.id && rule.far < far - 8) { aimed = v; met = n; way = d; } }
    }
    expect(aimed).toBeTruthy();
    const kit = met.root.parts.find((p: Any) => p instanceof Interactable), right = { inputType: 2, activeTargetingMode: 2, startPoint: hand, direction: way };
    kit.onHoverEnter.fire({ interactor: right });
    studio.run(0.1);
    expect([aimed.over, met.over]).toEqual([1, 0]);                                          // the light shows which one before the pinch
    kit.onTriggerStart.fire({ interactor: right });
    expect(c.getState().litIds).toEqual([aimed.item.id]);
    kit.onHoverExit.fire({ interactor: right });
    studio.run(0.1);
    expect([aimed.over, met.over]).toEqual([0, 0]);
    // Fingers closed round the thing itself mean that one, whatever lies behind it.
    kit.onTriggerStart.fire({ interactor: { ...right, activeTargetingMode: 1 } });
    expect(c.getEvents().map((e: Any) => e.id)).toEqual([aimed.item.id, met.item.id]);
  });

  it("puts nothing on the head: the shelf and the table stay where they are when it turns", async () => {
    const { c, cam } = lens();
    await walkTo(c, "choose");
    const before = c.buttonWorld(SAY.start), table = c.getState().tableCenter;
    cam.getTransform().setLocalRotation(G.quat.angleAxis(0.6, V(0, 1, 0)));
    cam.getTransform().setLocalPosition(V(8, 3, 2));
    studio.run(1);
    expect(c.buttonWorld(SAY.start).distance(before)).toBeLessThan(0.01);
    expect(c.getState().tableCenter).toEqual(table);
  });

  it("finds the real table when the glasses can, and stands the table on it", async () => {
    const { c, cam } = lens();
    studio.surface = -46;
    cam.getTransform().setLocalRotation(G.quat.angleAxis(-0.6, V(1, 0, 0)));
    studio.fire("OnStartEvent");
    studio.run(3);
    c.fixPlace(false);
    await until(() => c.getState().screen === "choose");
    expect(c.getState().tableCenter.y).toBeCloseTo(-46, 0);
  });

  it("lets the last screen sink into the table while the next one comes in, and then it's gone", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "choose");
    const row = c.chooser.root;
    c.press(SAY.start);
    await until(() => c.getState().screen === "round");
    studio.run(0.1);
    expect([row.destroyed, c.leaving.length]).toEqual([false, 1]);
    c.chooser?.choose("apples"); // nothing on its way out can be chosen
    studio.run(0.8);
    expect([row.destroyed, c.leaving.length]).toEqual([true, 0]);
    expect(c.getState().theme).toBe("lamps");
    await finish(c, 4, 4);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    const flower = c.flower.root;
    c.press(SAY.again);
    await until(() => c.getState().screen === "choose");
    studio.run(1);
    expect([flower.destroyed, c.leaving.length]).toEqual([true, 0]);
  });

  it("still moves nothing but light when `still` is on", async () => {
    const { c } = lens({ still: true }, { learned: "yes" });
    await walkTo(c, "round");
    await finish(c, 4, 4);
    c.press(SAY.good);
    studio.run(1.2);
    const petals: Any[] = [];
    studio.walk((o) => { if (/^Petal \d+$/.test(o.name)) petals.push(o.getTransform().s); });
    expect(petals).toHaveLength(8);
    for (const s of petals) { expect(s.x).toBeCloseTo(14, 3); expect(s.z).toBeCloseTo(14, 3); }
  });

  it("shares its paint: a round of 24 needs few materials", () => {
    const { c } = lens({ showIntro: false });
    studio.fire("OnStartEvent");
    studio.run(1);
    expect(c.getState().items).toHaveLength(24);
    expect(FakeMaterial.made).toBeLessThan(40);
  });
});

describe("what's seen from the chair", () => {
  /** Older Spectacles show about 27 by 35 degrees, SPECS about 32 by 42. */
  const WIDE = 30.2, TALL = 34, AIR = 0.2;
  const fits = (screen: string, matters: RegExp) => {
    const f = framed((n) => matters.test(n)), b = around(f.parts), parts = f.parts.filter((p) => !/^Mat/.test(p.name)), close: string[] = [];
    expect(f.parts.length, screen).toBeGreaterThan(1);
    expect(b.x1 - b.x0, screen + " is too wide").toBeLessThanOrEqual(WIDE);
    expect(b.y1 - b.y0, screen + " is too tall").toBeLessThanOrEqual(TALL);
    // Nothing stands on anything else. (The light round the feet of neighbours may meet.)
    parts.forEach((p, i) => parts.slice(i + 1).forEach((q) => { const g = gap(p, q); if (g < AIR && !(/^Thing/.test(p.name) && /^(Thing|Name)/.test(q.name))) close.push(`${p.name} and ${q.name}: ${g.toFixed(2)}`); }));
    expect(close, screen).toEqual([]);
  };
  for (const below of [30, 37, 46]) for (const side of ["L", "R"] as const) it(`fits, with nothing over anything else: a table ${below} cm below the eyes, the ${side === "L" ? "left" : "right"} side`, async () => {
    const { c } = lens(below === 46 ? { level: "dense" } : {}, { side }, below);
    studio.fire("OnStartEvent");
    studio.run(3);
    fits("the opening", /^(Title|Line|Table)/);
    c.fixPlace(false);
    await until(() => c.getState().screen === "choose");
    for (const theme of THEMES) { c.chooseThing(theme); studio.run(1.5); fits("choosing " + theme, /^(Title|Caption|Name|Mat|Thing|Button (Start|Left|Right))/); }
    c.chooseThing(side === "L" ? "lamps" : "flowers");
    c.press(SAY.start);
    await until(() => c.getState().screen === "learn");
    studio.run(2.5);
    fits("the lesson", /^(Title|Line|Thing|Button)/);
    c.press(SAY.gotIt);
    await until(() => c.getState().screen === "round");
    c.pause();
    studio.run(1);
    fits("paused", /^(Title|Line|Button (Carry|Finish))/);
    c.press(SAY.on);
    studio.run(0.6);
    await finish(c, 99, below === 37 ? 1 : 99);
    fits("how it felt", /^(Title|Button)/);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2.5);
    expect(c.getState().petals).toBe(below === 46 ? 20 : 8);
    fits("the flower", /^(Title|Button|Face|Count)/);
    c.press(SAY.done);
    studio.run(1);
    fits("the end", /^(Title|Button|Face|Count)/);
  }, 60_000);

  it("fits the longest things it says", async () => {
    const { c } = lens({}, { learned: "yes" });
    await walkTo(c, "round");
    await finish(c, 4, 4);
    c.press(SAY.dizzy);
    studio.run(1);
    fits("rest", /^(Title|Line)/);
  });

  // As the server sends it (family/src/lib/crypto.ts), with the widest letters too, and the older kind of code.
  for (const code of ["7K3 P9W", "WWW WWW", "PETAL-7K3P"]) it(`fits the family's code, whole and on one line: ${code}`, async () => {
    const { c } = lens({}, { learned: "yes" });
    studio.answer = (_url, body) => (body ? { status: 201, body: { pairCode: code } } : { status: 404, body: {} });
    await walkTo(c, "round");
    await finish(c, 4, 4);
    c.press(SAY.good);
    await until(() => c.getState().flowerOpen);
    studio.run(2);
    c.press(SAY.done);
    studio.run(1);
    c.press(SAY.send);
    expect(await until(() => c.getState().sendStatus === "pair")).toBe(true);
    studio.run(1);
    expect(c.getState().title).toBe(code);
    fits("the code", /^(Title|Line|Button|Face)/);
    const { box } = framed((n) => n === "Title");
    expect(box.x1 - box.x0).toBeLessThanOrEqual(27);
  });
});

describe("a button", () => {
  it("looks different at rest, pointed at, pressed and disabled, in more than how bright it is", () => {
    const { c } = lens({ showIntro: false });
    studio.fire("OnStartEvent");
    const { Pill } = kit, look = (main: boolean, state: string) => {
      const p = new Pill(c.stage, c.kit, { label: "Start", main, disabled: state === "disabled", press: () => {} });
      if (state === "pointed at" || state === "pressed") { p.point(true); for (let k = 0; k < 12; k++) p.update(1 / 30); }
      if (state === "pressed") { expect(p.press()).toBe(true); p.update(1 / 30); p.update(1 / 30); }
      expect(p.state).toBe(state);
      const part = (name: string) => p.body.children.find((o: Any) => o.name === name).parts[0].mainMaterial.mainPass.baseColor;
      return { slab: part("Slab"), halo: part("Halo"), edge: part("Edge"), out: p.body.getTransform().p.z, size: p.body.getTransform().s.x };
    };
    for (const main of [true, false]) {
      const [rest, over, down, off] = ["rest", "pointed at", "pressed", "disabled"].map((s) => look(main, s));
      expect(over.halo.w - rest.halo.w).toBeGreaterThan(0.8); // light spills past its edge
      expect(over.out).toBeGreaterThan(rest.out + 0.3);
      expect(down.out).toBeLessThan(rest.out);
      expect(down.size).toBeLessThan(0.98);
      expect(down.slab.z - over.slab.z).toBeGreaterThan(0.15); // it fills with pale light
      expect(off.slab.w).toBe(0); // no slab at all
      expect(off.edge.w).toBeLessThan(0.5);
    }
    expect(look(false, "disabled").halo.w).toBe(0);
  });
});

describe("the demo", () => {
  for (const mode of ["session", "intro"]) it(`plays its ${mode} by itself, to the end`, async () => {
    const { c } = lens({}, { learned: "yes" });
    const o = object("Demo"), d: Any = new DemoDirector(o);
    Object.assign(d, { controller: c, mode });
    o.parts.push(d);
    d.onAwake();
    studio.fire("OnStartEvent");
    const seen: string[] = [];
    expect(await until(() => { const s = c.getState().screen; if (seen[seen.length - 1] !== s) seen.push(s); return studio.log.some((l) => l.startsWith("[Demo] end")); }, 70)).toBe(true);
    if (mode === "session") expect(seen).toEqual(["round", "replay", "feel", "flower"]);
    else expect(seen).toEqual(["place", "choose", "learn", "round"]);
    expect(THINGS.lamps.many).toBe("Clay lamps");
  }, 30_000);
});

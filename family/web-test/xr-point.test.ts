// Pointing and pressing in a headset, with stand-ins for its hands: which thing a ray means, hands that go out of sight,
// hands that only rest, a tap on the button that lies on the table, and look and hold that never presses by accident.
import { Group, Quaternion, Vector3, type XRTargetRaySpace } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Preset } from "../../Assets/Scripts/Core/PurnaTypes";
import { aside, Meant, meetsBall } from "@/components/purna/xr/aim";
import type { Marks } from "@/components/purna/xr/marks";
import { Gaze, Pointing, type Aim, type Input } from "@/components/purna/xr/pointing";
import type { Sheet } from "@/components/purna/xr/sheet";

describe("which thing on the table a ray means", () => {
  it("is the one it passes closest to, and not a nearer one it only brushes", () => {
    const o = new Vector3(0, 0, 0), d = new Vector3(0, 0, -1), m = new Meant();
    m.try("near", o, d, 4, 0, -40, 5);
    expect(m.id).toBe("near");
    m.try("aimed at", o, d, 0.4, 0, -80, 5);
    expect(m.id).toBe("aimed at");
    m.try("missed", o, d, 9, 0, -30, 5);
    expect(m.id).toBe("aimed at");
    m.again();
    expect(m.id).toBe("");
    expect(aside(o, d, 3, 0, -30)).toBeCloseTo(0.1, 9);
    expect(aside(o, d, 3, 0, 30)).toBe(Infinity);
  });

  /** How many whole lamps light when a hand beside the chest points at each, with a degree of wobble. `low`: how far the table
   *  is below the eyes (cm). */
  function hits(preset: Preset, low: number, pick: (o: Vector3, d: Vector3, all: { id: string; x: number; y: number; z: number; r: number }[]) => string) {
    let seed = 7, good = 0, all = 0;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), wobble = () => (rnd() + rnd() + rnd() - 1.5) * 2 * Math.tan(Math.PI / 180);
    for (let s = 1; s <= 24; s++) {
      const e = new PurnaEngine({ preset, seed: s }), items = e.items("near"), balls = items.map((i) => ({ id: String(i.id), x: i.x, y: -low + 1.2, z: -65 + i.u, r: i.sizeCm / 2 + 1.2 })), o = new Vector3(17, -20, -30);
      items.forEach((it, i) => {
        if (it.kind !== "whole") return;
        const b = balls[i], to = new Vector3(b.x, b.y, b.z).sub(o), far = to.length();
        to.add(new Vector3(wobble() * far, wobble() * far, wobble() * far)).normalize();
        all++;
        if (pick(o, to, balls) === b.id) good++;
      });
    }
    return good / all;
  }
  const meant = (o: Vector3, d: Vector3, all: { id: string; x: number; y: number; z: number; r: number }[]) => { const m = new Meant(); for (const b of all) m.try(b.id, o, d, b.x, b.y, b.z, b.r); return m.id; };
  const first = (o: Vector3, d: Vector3, all: { id: string; x: number; y: number; z: number; r: number }[]) => all.map((b) => ({ id: b.id, far: meetsBall(o, d, b.x, b.y, b.z, b.r) })).filter((b) => b.far >= 0).sort((a, b) => a.far - b.far)[0]?.id ?? "";
  // 30 cm: the evening room's table, and one set in the air. 45 cm: a real one, from a chair. On the hardest level the lamps
  // stand so close that a degree of wobble is a third of the way to the next.
  it.each([["easy", 30, 0.95], ["standard", 30, 0.95], ["hard", 30, 0.95], ["dense", 30, 0.9], ["easy", 45, 0.98], ["standard", 45, 0.98], ["dense", 45, 0.95]] as [Preset, number, number][])("so a hand lights the lamp it's aimed at: %s, a table %i cm below the eyes", (preset, low, least) => {
    expect(hits(preset, low, meant)).toBeGreaterThan(least);
  });
  it("which the first one met wouldn't be, on a table that high", () => expect(hits("standard", 30, first)).toBeLessThan(0.6));
});

// ---- a hand, a table and two buttons, without a headset -----------------------------------------------------------------
const mark = (): unknown => new Proxy({}, { get: (_, k) => (k === "then" ? undefined : () => mark()) });
const sheet = { cut: () => ({}) } as unknown as Sheet, cursors = { take: mark } as unknown as Marks;
class Hand {
  space = new Group() as unknown as XRTargetRaySpace; hand = new Group() as Input["hand"]; input: Input; tip = new Group();
  constructor(handedness: "left" | "right", hand = true) {
    this.input = { space: this.space, hand: this.hand, source: { targetRayMode: "tracked-pointer", handedness, profiles: [], ...(hand ? { hand: {} } : {}) } as unknown as XRInputSource, seen: [] };
    this.hand.joints = { "index-finger-tip": this.tip } as never;
    this.space.matrixAutoUpdate = false;
    this.space.visible = this.tip.visible = true;
  }
  /** Points from one place in the room at another (centimetres). */
  aim(from: Vector3, to: Vector3) { const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), to.clone().sub(from).normalize()); this.space.matrix.compose(from.clone().multiplyScalar(0.01), q, new Vector3(1, 1, 1)); }
  say(type: string) { this.space.dispatchEvent({ type } as never); }
}
const LAMP = new Vector3(-20, -28, -60), OTHER = new Vector3(20, -28, -60), LEFT = new Vector3(-20, -25, -25), RIGHT = new Vector3(20, -25, -25);
/** Finish: flat on the table, 16 by 7 cm, its face at y = -26. */
const FINISH = { x: 44, y: -26, z: -46 };

describe("with hands", () => {
  let t = 0, pressed: string[] = [], left: Hand, right: Hand, pointing: Pointing, down = "";
  const aim: Aim = {
    find(from, way, hit) { const m = new Meant(); m.try("lamp", from, way, LAMP.x, LAMP.y, LAMP.z, 4); m.try("other", from, way, OTHER.x, OTHER.y, OTHER.z, 4); hit.id = m.id; hit.far = m.far; hit.button = hit.lying = false; },
    within() {},
    under(tip, hit) { if (Math.abs(tip.x - FINISH.x) < 8 && Math.abs(tip.z - FINISH.z) < 3.5) { hit.id = "finish"; hit.far = tip.y - FINISH.y; hit.lying = true; } },
    press(id, _button, hand, by) { pressed.push(`${id} ${hand ?? ""} ${by}`); },
    down(id) { down = id; },
  };
  /** Lets time pass, a frame at a time. */
  const pass = (s: number, round = true, each?: (k: number) => void) => { const n = Math.max(1, Math.round(s * 60)); for (let i = 1; i <= n; i++) { t += s / n; each?.(i / n); pointing.update(new Vector3(), true, round); } };
  beforeEach(() => {
    t = 100; pressed = []; down = "";
    vi.spyOn(performance, "now").mockImplementation(() => t * 1000);
    left = new Hand("left"); right = new Hand("right");
    pointing = new Pointing([left.input, right.input], new Group(), new Group(), sheet, cursors, aim);
    left.aim(LEFT, LAMP); right.aim(RIGHT, OTHER);
  });
  afterEach(() => vi.restoreAllMocks());

  it("a hand the headset has lost sight of points at nothing, presses nothing, and isn't there to press with", () => {
    pass(0.1);
    expect([...pointing.on].sort()).toEqual(["lamp", "other"]);
    left.space.visible = left.tip.visible = right.space.visible = right.tip.visible = false;
    pass(0.1);
    expect(pointing.on.size).toBe(0);
    expect(pointing.any).toBe(false);
    left.say("selectstart"); left.say("select"); left.say("selectend");
    expect(pressed).toEqual([]);
    expect(pointing.pressed).toBe(-1);
  });

  it("a pinch still counts when the hand goes out of sight in the middle of it", () => {
    left.say("selectstart");
    left.space.visible = false;
    left.say("select");
    expect(pressed).toEqual(["lamp L a hand"]);
  });

  it("in a round only the hand that's at it marks anything, and only while it moves", () => {
    right.say("selectstart"); right.say("select"); right.say("selectend");
    pass(0.1);
    expect([...pointing.on]).toEqual(["other"]);                                              // not what the left one happens to lie toward
    pass(3.2);
    expect(pointing.on.size).toBe(0);                                                         // the right one has come to rest too
    pass(0.2, true, (k) => right.aim(RIGHT.clone().setX(RIGHT.x + 4 * k), OTHER));
    expect([...pointing.on]).toEqual(["other"]);
    left.say("selectstart");                                                                  // a resting hand can always press, and is the one that's at it then
    left.say("select"); left.say("selectend");
    pass(0.05);
    expect([...pointing.on]).toEqual(["lamp"]);
    expect(pressed).toEqual(["other R a hand", "lamp L a hand"]);
  });

  it("anywhere else both hands may point, however still they are", () => {
    pass(5, false);
    expect([...pointing.on].sort()).toEqual(["lamp", "other"]);
  });

  const over = (x: number, y: number, z = FINISH.z) => right.tip.position.set(x, y, z).multiplyScalar(0.01);
  it("a tap on Finish ends the round: down through it and up again", () => {
    over(FINISH.x, -22); pass(0.1);
    pass(0.15, true, (k) => over(FINISH.x, -22 - 7 * k));
    expect(pressed).toEqual([]);
    expect(down).toBe("finish");
    pass(0.2, true, (k) => over(FINISH.x + k, -29 + 7 * k));
    expect(pressed).toEqual(["finish R a fingertip"]);
    expect(down).toBe("");
    pass(1);
    expect(pressed).toHaveLength(1);
  });

  it("a hand that comes to rest on it, slides over it or passes through it doesn't", () => {
    over(FINISH.x, -22); pass(0.1);
    pass(0.2, true, (k) => over(FINISH.x, -22 - 7 * k));
    pass(2);
    pass(0.2, true, (k) => over(FINISH.x, -29 + 7 * k));                                      // rested, and lifted off later
    pass(0.1, true, (k) => over(FINISH.x - 5, -22 - 5 * k));
    pass(0.2, true, (k) => over(FINISH.x - 5 + 20 * k, -27));                                 // slid off its side
    pass(0.1, true, (k) => over(FINISH.x - 5, -22 - 5 * k));
    pass(0.2, true, (k) => over(FINISH.x - 5 + 10 * k, -27 + 5 * k));                         // brushed across
    expect(pressed).toEqual([]);
  });
});

describe("look and hold", () => {
  let id = "", button = true, lying = false, pressed: number[] = [], t = 0, gaze: Gaze;
  const aim = { find: (_o: Vector3, _d: Vector3, hit: { id: string; far: number; button: boolean; lying: boolean }) => { Object.assign(hit, { id, far: 90, button, lying }); }, press: () => pressed.push(t) } as unknown as Aim;
  const look = (s: number, live = true) => { const n = Math.round(s * 50); for (let i = 0; i < n; i++) { t += 0.02; gaze.update(t, 0.02, new Vector3(), new Vector3(0, 0, -1), live); } };
  beforeEach(() => { id = ""; button = true; lying = false; pressed = []; t = 10; gaze = new Gaze(sheet, cursors, { dot: () => {} } as unknown as Pointing, aim, { button: 2, thing: 1.5 }); });

  it("a button looked at once the words have been read takes two seconds", () => {
    gaze.fresh(t, 6);
    look(2.6);
    id = "start"; look(2);
    expect(pressed).toHaveLength(0);
    look(0.3);
    expect(pressed).toHaveLength(1);
    look(9);
    expect(pressed).toHaveLength(1);                                                          // and only once, however long they stay
  });

  it("a button that comes up where the head already was waits for the words, and then takes longer", () => {
    id = "tired"; look(3);
    expect(pressed).toHaveLength(1);
    id = "done"; gaze.fresh(t, 20); look(5 + 2.5);                                            // "You found 2 of 4 on the left …", with Done right below
    expect(pressed).toHaveLength(1);
    look(1.4);
    expect(pressed).toHaveLength(2);
  });

  it("a button pressed by a look has to be left before it can be pressed again, whatever it says now", () => {
    id = "side"; look(2.4);
    gaze.fresh(t, 5);
    look(12);
    expect(pressed).toHaveLength(1);
    id = ""; look(0.1); id = "side"; look(2.4);
    expect(pressed).toHaveLength(2);
  });

  it("words that come up don't hold back a lamp", () => {
    id = "item:3"; button = false; look(1);
    gaze.fresh(t, 8);                                                                         // "The bell rang on the left."
    look(0.7);
    expect(pressed).toHaveLength(1);
  });

  it("Finish, which lies where heads come to rest, takes twice as long", () => {
    id = "finish"; lying = true; look(4);
    expect(pressed).toHaveLength(0);
    look(0.3);
    expect(pressed).toHaveLength(1);
  });

  it("nothing is pressed while the headset's menu is open, nor by the time it was", () => {
    id = "on"; look(1.8);
    look(3, false);
    expect(pressed).toHaveLength(0);
    look(1);
    t += 90; gaze.again(t);                                                                   // no pictures for a minute and a half
    look(1.9);
    expect(pressed).toHaveLength(0);
    look(0.4);
    expect(pressed).toHaveLength(1);
  });
});

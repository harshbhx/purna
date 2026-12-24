// Pointing and pressing in a headset, with stand-ins for its hands: hands that go out of sight, hands that only rest, a weak one
// that twitches where it lies, a tap on the button that lies on the table, and look and hold that never presses by accident. Which thing a ray means is the engine's
// rule (tools/test/aim.test.ts).
import { Group, Quaternion, Vector3, type XRTargetRaySpace } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Meant } from "../../Assets/Scripts/Core/Aim";
import type { Marks } from "@/components/purna/xr/marks";
import { Gaze, Pointing, type Aim, type Input } from "@/components/purna/xr/pointing";
import type { Sheet } from "@/components/purna/xr/sheet";

// ---- a hand, a table and two buttons, without a headset -----------------------------------------------------------------
const mark = (): unknown => new Proxy({}, { get: (_, k) => (k === "then" ? undefined : () => mark()) });
const sheet = { cut: () => ({}) } as unknown as Sheet, cursors = { take: mark } as unknown as Marks;
class Hand {
  space = new Group() as unknown as XRTargetRaySpace; hand = new Group() as Input["hand"]; input: Input; tip = new Group();
  constructor(handedness: "left" | "right", hand = true, profiles: string[] = []) {
    this.input = { space: this.space, hand: this.hand, source: { targetRayMode: "tracked-pointer", handedness, profiles, ...(hand ? { hand: {} } : {}) } as unknown as XRInputSource, seen: [] };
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
  const pinch = (h: Hand) => { h.say("selectstart"); h.say("select"); h.say("selectend"); };
  beforeEach(() => {
    t = 100; pressed = []; down = "";
    vi.spyOn(performance, "now").mockImplementation(() => t * 1000);
    left = new Hand("left"); right = new Hand("right");
    pointing = new Pointing([left.input, right.input], new Group(), new Group(), sheet, cursors, aim);
    // Both come up from the lap.
    left.aim(LEFT.clone().setY(-45), LAMP); right.aim(RIGHT.clone().setY(-45), OTHER);
    pass(0.1);
    left.aim(LEFT, LAMP); right.aim(RIGHT, OTHER);
    pass(0.1);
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
    pinch(right);                                                                             // the hand at work can always press, however still it was
    pass(4);
    pinch(right);
    left.aim(LEFT.clone().setX(LEFT.x - 5), LAMP); pass(0.05);                                 // the other one is lifted, and then it's that one's turn
    pinch(left);
    pass(0.05);
    expect([...pointing.on]).toEqual(["lamp"]);
    expect(pressed).toEqual(["other R a hand", "other R a hand", "other R a hand", "lamp L a hand"]);
  });

  it("a weak hand that lies there and twitches presses nothing, however often, and the good one goes on", () => {
    pinch(right);
    pass(3.2, true, (k) => right.aim(RIGHT.clone().setX(RIGHT.x + 4 * k), OTHER));
    for (let i = 0; i < 12; i++) { pinch(left); pass(2.5); }
    expect(pressed).toEqual(["other R a hand"]);
    expect(pointing.pressed).toBeLessThan(101);
    pass(0.2, true, (k) => right.aim(RIGHT.clone().setX(RIGHT.x - 4 * k), OTHER));
    pinch(right);
    expect(pressed).toEqual(["other R a hand", "other R a hand"]);
  });
  it("nor when somebody has just laid it down somewhere else, or it slides a little", () => {
    pinch(right);
    pass(0.4, true, (k) => left.aim(LEFT.clone().setX(LEFT.x + 9 * k), LAMP));
    pass(1.8); pinch(left);
    for (let i = 0; i < 8; i++) { pass(2.4, true, (k) => left.aim(LEFT.clone().setX(LEFT.x + 9 + i + k), LAMP)); pinch(left); }
    expect(pressed).toEqual(["other R a hand"]);
  });
  it("one that hasn't moved since it was first seen presses nothing outside a round either, but a pinch that's meant comes again at once", () => {
    left = new Hand("left");
    left.aim(LEFT, LAMP);
    pointing = new Pointing([left.input], new Group(), new Group(), sheet, cursors, aim);
    pass(1, false);
    pinch(left); pass(2.5, false); pinch(left); pass(2.5, false);
    expect(pressed).toEqual([]);
    expect(pointing.on.size, "and what it can't press it doesn't point at").toBe(0);
    pinch(left); pass(0.7, false); pinch(left);
    expect(pressed).toEqual(["lamp L a hand"]);
  });
  it("a controller that knows where the fingers lie on it is still a controller: it has a trigger, and presses without being lifted first", () => {
    // Steam Frame and Index: "hand-tracking" is given, and the joints come from the controller.
    right = new Hand("right", true, ["valve-frame", "oculus-touch-v3", "generic-trigger-squeeze-thumbstick"]);
    right.aim(RIGHT, OTHER);
    pointing = new Pointing([right.input], new Group(), new Group(), sheet, cursors, aim);
    pass(1);
    expect(pointing.trigger).toBe(true);
    pinch(right);
    expect(pressed).toEqual(["other R a controller"]);
  });
  it("and a hand without joints, because nobody allowed the headset to follow it, is still a hand: it pinches, and one that only lies there presses nothing", () => {
    left = new Hand("left", false, ["generic-hand-select", "generic-trigger"]);
    left.aim(LEFT, LAMP);
    pointing = new Pointing([left.input], new Group(), new Group(), sheet, cursors, aim);
    pass(1);
    expect(pointing.trigger).toBe(false);
    pinch(left);
    expect(pressed).toEqual([]);
    left.aim(LEFT.clone().setX(LEFT.x - 5), LAMP); pass(0.05);
    pinch(left);
    expect(pressed).toEqual(["lamp L a hand"]);
  });
  it("eyes with a pinch aren't a hand that lies there, though they go by a hand's name: the very first one counts", () => {
    // Vision Pro: the pinch comes as a pointer of its own, called "generic-hand-select", and is gone again after it.
    const eyes = new Hand("right", false, ["generic-hand-select"]);
    Object.assign(eyes.input.source!, { targetRayMode: "transient-pointer" });
    eyes.aim(new Vector3(), OTHER);
    pointing = new Pointing([eyes.input], new Group(), new Group(), sheet, cursors, aim);
    eyes.say("connected");
    for (const round of [false, true]) { pass(0.1, round); pinch(eyes); }
    expect(pressed).toEqual(["other R eyes and a pinch", "other R eyes and a pinch"]);
    expect([pointing.eyes, pointing.trigger]).toEqual([true, false]);
  });
  it("while the table is being found any pinch will do, because what counts is where they look", () => {
    left = new Hand("left");
    left.aim(LEFT, LAMP);
    pointing = new Pointing([left.input], new Group(), new Group(), sheet, cursors, aim);
    pointing.easy = true;
    pass(1, false); pinch(left);
    expect(pressed).toHaveLength(1);
    pointing.easy = false;
    pass(3, false); pinch(left);
    expect(pressed, "which doesn't make it the hand at work").toHaveLength(1);
  });
  it("a hand they don't use isn't there at all, whatever it does", () => {
    pointing.only = "R";
    pinch(left);
    left.aim(LEFT.clone().setX(LEFT.x - 9), LAMP); pass(0.1); pinch(left);
    expect(pressed).toEqual([]);
    expect([...pointing.on]).toEqual(["other"]);
    left.tip.position.set(FINISH.x, -22, FINISH.z).multiplyScalar(0.01); pass(0.1);
    pass(0.15, true, (k) => left.tip.position.set(FINISH.x, -22 - 7 * k, FINISH.z).multiplyScalar(0.01));
    pass(0.2, true, (k) => left.tip.position.set(FINISH.x, -29 + 7 * k, FINISH.z).multiplyScalar(0.01));
    expect(pressed, "nor its fingertip").toEqual([]);
    right.space.visible = false; pass(0.1);
    expect(pointing.any, "with the other one out of sight there's nothing to press with").toBe(false);
    right.space.visible = true; pass(0.1); pinch(right);
    expect(pressed).toEqual(["other R a hand"]);
  });
  it("the hand at work is still that after it dropped out for a moment", () => {
    pinch(right);
    const was = right.input.source;
    right.space.dispatchEvent({ type: "disconnected", data: was } as never); right.input.source = null;
    pass(1);
    right.input.source = was; right.say("connected");
    pass(0.1); pinch(right);
    expect(pressed).toEqual(["other R a hand", "other R a hand"]);
  });

  it("when that hand lies down, the other one takes over as soon as it moves", () => {
    right.say("selectstart"); right.say("select"); right.say("selectend");
    pass(3.2);                                                                                // the right one rests in the lap
    pass(0.5, true, (k) => left.aim(LEFT.clone().setX(LEFT.x - 4 * k), LAMP));
    expect([...pointing.on]).toEqual(["lamp"]);
    pass(0.2, true, (k) => right.aim(RIGHT.clone().setX(RIGHT.x + 4 * k), OTHER));            // and has it back when it's lifted
    expect([...pointing.on]).toEqual(["other"]);
  });

  it("knows a trigger from a hand, by what's there and then by what pressed last", () => {
    expect(pointing.trigger).toBe(false);
    const stick = new Hand("right", false), both = new Pointing([left.input, stick.input], new Group(), new Group(), sheet, cursors, aim);
    expect(both.trigger).toBe(false);                                                         // a hand comes first where both are there
    stick.aim(RIGHT, OTHER);
    stick.say("selectstart"); stick.say("select"); stick.say("selectend");
    expect(both.trigger).toBe(true);
    const only = new Pointing([stick.input], new Group(), new Group(), sheet, cursors, aim);
    expect(only.trigger).toBe(true);
    stick.space.visible = false;
    expect(only.trigger).toBe(false);
  });

  it("anywhere else both hands may point once they've been lifted, however still they are then", () => {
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

  it("a lamp that a tap or a hand has lit isn't pressed once more by the look that was on it", () => {
    id = "item:3"; button = false; look(0.5);
    gaze.done("item:9"); gaze.done("item:3");
    look(6);
    expect(pressed).toHaveLength(0);
    id = "item:4"; look(1.8);
    expect(pressed).toHaveLength(1);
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

  it("says what it's on already, so a look that slips off its edge can be forgiven", () => {
    const asked: (string | undefined)[] = [], find = aim.find as unknown as (o: Vector3, d: Vector3, hit: object) => void;
    gaze = new Gaze(sheet, cursors, { dot: () => {} } as unknown as Pointing, { ...aim, find: (o: Vector3, d: Vector3, hit: object, held?: string) => { asked.push(held); find(o, d, hit); } } as unknown as Aim, { button: 2, thing: 1.5 });
    id = "item:3"; button = false; look(0.04);
    expect(asked).toEqual(["", "item:3"]);
  });

  // A hint comes every six seconds, and its words once held Finish back again each time.
  it("Finish isn't held back by a hint's words", () => {
    id = "finish"; lying = true;
    for (let i = 0; i < 4; i++) { gaze.fresh(t, 7); look(1.05); }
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

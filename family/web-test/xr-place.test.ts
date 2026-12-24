// Setting down the table in somebody's own room (components/purna/xr/placing.ts): only on a surface the headset found or where
// they look down, never in the air in front of them while they read, and once a table is found it stays found.
import { Quaternion, Vector3 } from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { Placing } from "@/components/purna/xr/placing";
import type { Stage } from "@/components/purna/xr/stage";
import { tablePoint, type Placement } from "@/lib/xr-math";

const lit: { corners: number[] } = { corners: [] };
/** A mark that only remembers how bright it was asked to be. */
const mark = (i: number): unknown => { const m: unknown = new Proxy({}, { get: (_, k) => (k === "fade" ? (to: number) => { if (i < 4) lit.corners[i] = to; return m; } : k === "then" ? undefined : () => m) }); return m; };
let taken = 0;
const stage = () => { taken = 0; return { sheet: { cut: () => ({}) }, flat: { take: () => mark(taken++) }, sound: { light() {} }, calm: false } as unknown as Stage; };

/** A head 1.2 m up, turned (left is positive) and tipped (down is positive), in degrees. */
const HEAD = new Vector3(0, 1.2, 0), rad = Math.PI / 180;
const look = (down: number, left = 0) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), left * rad).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -down * rad));
/** A level place the headset found, as a hit test gives it. */
const top = (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
/** Reading the words over the table, and looking at the middle of it. */
const READING = look(10), TABLE = look(35);

describe("setting down their own table", () => {
  let p: Placing, t: number, at: Placement | null;
  const ahead = (q: Quaternion) => new Vector3(0, 0, -1).applyQuaternion(q);
  /** Lets time pass while they look somewhere. True once holding still has set it. */
  const pass = (s: number, q: Quaternion, found?: Float32Array, looking = false) => { let set = false; for (let i = 0; i < s * 60; i++) { t += 1 / 60; at = p.follow(t, 1 / 60, at, found, HEAD, q); set ||= p.still(t, ahead(q), q, looking); } return set; };
  const middle = () => tablePoint(at!, 0, -30, -65);
  beforeEach(() => { p = new Placing(stage()); t = 0; at = null; p.begin(); });

  it("never sets itself while they read straight ahead, however still they are", () => {
    expect(pass(60, READING)).toBe(false);
    expect(p.ready(READING), "nor does a press").toBe(false);
    expect(pass(60, READING, undefined, true)).toBe(false);
  });
  it("is set by holding still, or by a press, where they look down at it", () => {
    expect(pass(2.4, TABLE)).toBe(false);
    expect(pass(0.3, TABLE)).toBe(true);
    expect(p.ready(TABLE)).toBe(true);
    expect(middle().y).toBeCloseTo(1.2 - 0.65 * Math.tan(35 * rad), 2);
  });
  it("waits for a surface while the headset is still looking for one", () => {
    expect(pass(6, TABLE, undefined, true)).toBe(false);
    expect(pass(2.7, TABLE, top(0, 0.75, -0.6), true)).toBe(true);
    expect(middle().y).toBeCloseTo(0.75, 3);
  });
  it("stays on the table that was found while they read the words again, and a press then sets it there", () => {
    pass(1, TABLE, top(0, 0.75, -0.65));
    pass(5, READING);
    expect(p.ready(READING)).toBe(true);
    expect(middle().distanceTo(new Vector3(0, 0.75, -0.65))).toBeLessThan(0.005);
    expect(pass(8, READING), "but holding still on the words doesn't").toBe(false);
  });
  it("lets go of it once they turn away, or look down at another place", () => {
    pass(1, TABLE, top(0, 0.75, -0.65));
    pass(0.2, look(0, -60));
    expect(p.ready(look(0, -60))).toBe(true);                                                 // for a moment: that the words are out of view already stops a press then (index.ts)
    pass(1.2, look(0, -60));
    expect(p.ready(look(0, -60))).toBe(false);
    pass(1, TABLE, top(0, 0.75, -0.65));
    pass(2, look(50));
    expect(middle().y, "it goes where they look").toBeLessThan(0.5);
  });
  it("lands right on the surface, though the outline was still on its way there", () => {
    pass(1, TABLE);
    pass(0.05, TABLE, top(0, 0.75, -0.65));
    expect(Math.abs(middle().y - 0.75)).toBeGreaterThan(0.001);
    at = p.open(t, at!, HEAD);
    expect(middle().y).toBeCloseTo(0.75, 6);
  });
  it("is as high as the table is, though each measure of it is off a little, and one now and then by a lot", () => {
    // Worked out from depth, a surface comes out up to two centimetres too high or too low, and now and then a cup's rim is taken for it.
    const off = [0.018, -0.012, 0.006, -0.02, 0.011, -0.004, 0.015, -0.017, 0.002, -0.009, 0.02, -0.013], seen = (i: number) => top(0, 0.75 + (i % 23 === 22 ? 0.11 : off[(i * 7) % off.length]), -0.65), high: number[] = [];
    for (let i = 0; i < 90; i++) { pass(1 / 60, TABLE, seen(i)); if (i > 30) high.push(tablePoint(p.open(t, at!, HEAD), 0, -30, -65).y); }
    expect(Math.max(...high.map((y) => Math.abs(y - 0.75))), "how far above or below it, whenever they press (m)").toBeLessThan(0.008);
  });
  it("but looking from one table to another, a hand's width lower, goes there at once", () => {
    pass(2, TABLE, top(0, 0.75, -0.65));
    pass(0.1, TABLE, top(0, 0.65, -0.65));
    at = p.open(t, at!, HEAD);
    expect(middle().y).toBeCloseTo(0.65, 6);
  });
  it("can be set down again, and starts looking afresh", () => {
    pass(3, TABLE, top(0, 0.75, -0.65));
    at = p.open(t, at!, HEAD);
    p.begin();
    expect(p.ready(READING)).toBe(false);
    expect(pass(1, TABLE, top(0.3, 0.75, -0.7))).toBe(false);
    expect(middle().x).toBeCloseTo(0.3, 2);
  });
  it("shows a dimmer outline where it can't be set down", () => {
    p.update(1, 1 / 60, true, false, "L", false);
    expect(lit.corners).toEqual([0.4, 0.4, 0.4, 0.4]);
    p.update(1, 1 / 60, true, false, "L", true);
    expect(lit.corners).toEqual([1, 1, 1, 1]);
  });
});

// A phone is held over the table itself and pointed down at it, often steeply. Under somebody's eyes that would be their lap, and for a
// while it was taken for that here too: the outline then hung half a metre under the table, and a tap set it there.
describe("a phone held 45 cm over the table", () => {
  let p: Placing, t: number, at: Placement | null;
  beforeEach(() => { p = new Placing(Object.assign(stage(), { phone: true })); t = 0; at = null; p.begin(); });
  /** Where the phone points at a table 45 cm under it, and what lies in its picture: half a tall phone's picture is about 33 degrees. */
  const meets = (q: Quaternion, y = 0.75) => { const f = new Vector3(0, 0, -1).applyQuaternion(q), k = (y - HEAD.y) / f.y; return top(HEAD.x + f.x * k, y, HEAD.z + f.z * k); };
  const pass = (s: number, q: Quaternion, found?: Float32Array) => { for (let i = 0; i < s * 30; i++) { t += 1 / 30; at = p.follow(t, 1 / 30, at, found, HEAD, q); } };
  const middle = () => tablePoint(at!, 0, -30, -65), off = (q: Quaternion) => (middle().sub(HEAD).angleTo(new Vector3(0, 0, -1).applyQuaternion(q)) / rad);
  const turned = () => Math.round((at!.yaw / rad) * 10) / 10;

  it.each([30, 45, 60, 70, 80, 90])("pointed down by %d degrees: the outline lies on that table, in the picture, and nothing of it behind the phone", (down) => {
    for (const left of [0, 40]) {
      at = null; p.begin();
      const q = look(down, left);
      pass(1.5, q, meets(q));
      expect(middle().y).toBeCloseTo(0.75, 3);
      expect(off(q), "degrees off the middle of the picture").toBeLessThan(33);
      expect(turned(), "it faces whoever holds the phone").toBeCloseTo(left, 0);
      expect(Math.hypot(middle().x, middle().z)).toBeGreaterThan(0.225);
      expect(p.ready(q)).toBe(true);
    }
  });
  it("pointed almost straight down by a hand that shakes: the table doesn't spin", () => {
    const shaky = (deg: number) => look(86).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, -1), deg * rad)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), deg * rad)), all: number[] = [];
    for (let i = 0; i < 40; i++) { const q = shaky(3 * Math.sin(i)); pass(1 / 30, q, meets(q)); if (i > 5) all.push(turned()); }
    expect(Math.max(...all) - Math.min(...all)).toBeLessThan(8);
  });
  it.each([25, 45, 60, 75, 90])("finds nothing, in the dark or on a bare white table, pointed down by %d degrees: laid by eye where a table under a phone would be", (down) => {
    const q = look(down);
    pass(1.5, q);
    expect(HEAD.y - middle().y).toBeCloseTo(0.4, 2);
    expect(off(q)).toBeLessThan(33);
    expect(p.ready(q)).toBe(true);
  });
  it("the floor beside the table isn't one", () => {
    const q = look(70), floor = meets(q, 0);
    pass(1.5, q, floor);
    expect(HEAD.y - middle().y, "by eye, and not on the floor").toBeCloseTo(0.4, 2);
  });
});

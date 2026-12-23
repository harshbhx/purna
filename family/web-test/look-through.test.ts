// /look: the headsets on the list are the ones the tests pretend with, and the sums that turn a mouse into a head and a hand.
import { Quaternion, Vector3 } from "three";
import { describe, expect, test } from "vitest";
import { DEVICES } from "../e2e/headsets/devices";
import { AHEAD, DOWN, drag, EYES, follow, frameOf, gazeAt, pointedAt, TABLE, tableIn, TOP, toward, turnFor, UP, wayTo } from "../web/src/lib/look-around";
import { LOOK_DEVICES, lookDevice, seenOf } from "../web/src/lib/look-devices";
import { placeInFront, tablePoint } from "../web/src/lib/xr-math";
import { NEAR_FIELD } from "../../Assets/Scripts/Core/PurnaTypes";

const RAD = Math.PI / 180;
/** A laptop's picture, a phone's, and a phone's held sideways. */
const SIZES = [[1408, 570], [390, 385], [740, 310]] as const;

describe("the headsets", () => {
  test("are the ones the tests play whole sittings on, but for what people can try themselves", () => {
    expect(LOOK_DEVICES.map((d) => d.id).sort()).toEqual(DEVICES.map((d) => d.id).filter((id) => id !== "android-phone" && id !== "cardboard").sort());
  });
  for (const d of LOOK_DEVICES) test(`${d.name}: the same numbers as in the tests`, () => {
    const t = DEVICES.find((x) => x.id === d.id)!, plain = (s: string) => s.replace(/’/g, "'");
    expect({ name: d.name, view: d.view, seen: d.seen, input: d.input, also: d.also, one: !!d.oneHanded, browser: plain(d.browser), notes: d.notes.map(plain) })
      .toEqual({ name: t.name, view: t.view, seen: t.seen, input: t.input, also: t.also, one: !!t.oneHanded, browser: t.browser, notes: t.notes });
    expect(d.room).toBe(t.ownRoom ?? "evening");
    expect(!!d.byEye).toBe(!!t.ownRoom && !t.features.includes("hit-test"));
  });
  test("an address nobody made leads to the first one", () => {
    expect(lookDevice("nothing").id).toBe(LOOK_DEVICES[0].id);
    expect(lookDevice("specs").name).toBe("Snap SPECS");
  });
});

describe("the picture", () => {
  test("shows every view to one scale, with straight ahead in the middle", () => {
    const [w, h] = SIZES[0], wide = frameOf(w, h, lookDevice("quest-3").view), narrow = frameOf(w, h, lookDevice("spectacles").view);
    for (const f of [wide, narrow]) { expect(f.left + f.width / 2).toBeCloseTo(w / 2, 6); expect(f.top + f.height / 2).toBeCloseTo(h / 2, 6); }
    expect(wide.width / narrow.width).toBeCloseTo(Math.tan(55 * RAD) / Math.tan(lookDevice("spectacles").view.left * RAD), 6);
  });
  test("draws no more of a view than the page has room for", () => {
    for (const [w, h] of SIZES) for (const d of LOOK_DEVICES) {
      const { at, drawn } = frameOf(w, h, d.view);
      expect(at.left).toBeGreaterThanOrEqual(-1e-6);
      expect(at.top).toBeGreaterThanOrEqual(-1e-6);
      expect(at.left + at.width).toBeLessThanOrEqual(w + 1e-6);
      expect(at.top + at.height).toBeLessThanOrEqual(h + 1e-6);
      expect(at.width / at.height).toBeCloseTo((drawn.l + drawn.r) / (drawn.u + drawn.d), 6);
    }
  });
});

describe("the hand", () => {
  test("points straight ahead from the middle of the picture, and to the side the mouse is on", () => {
    const [w, h] = SIZES[0], ahead = wayTo(0, 0, w, h, 0, DOWN);
    expect(ahead[0]).toBeCloseTo(0, 9);
    expect(Math.asin(ahead[1])).toBeCloseTo(DOWN, 9);
    expect(wayTo(0.5, 0, w, h, 0, DOWN)[0]).toBeGreaterThan(0.2);
    expect(wayTo(0, 0, w, h, 0.4, 0)[0]).toBeCloseTo(-Math.sin(0.4), 9);                     // the head turned to the left
    expect(Math.atan(-wayTo(0, -1, w, h, 0, 0)[1] / wayTo(0, -1, w, h, 0, 0)[2])).toBeCloseTo(Math.atan(UP), 9);   // the top of the picture
  });
  test("is on the table when it points down, and at the words over its far edge when it doesn't", () => {
    const [w, h] = SIZES[0], down = pointedAt(wayTo(0.1, 0.3, w, h, 0, DOWN)), up = pointedAt(wayTo(0, -0.7, w, h, 0, DOWN));
    expect(down[1]).toBeCloseTo(TABLE, 9);
    expect(down[2]).toBeLessThan(TOP.near);
    expect(up[2]).toBeCloseTo(TOP.far + 0.15, 9);
    expect(up[1]).toBeGreaterThan(TABLE);
  });
  test("meets the evening room's own table, which Purna sets as far below the eyes as it does in a headset", () => {
    const [w, h] = SIZES[0], set = placeInFront(new Vector3(0, EYES, 0), new Quaternion()), top = tablePoint(set, NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ);
    expect(tableIn("evening")).toBeCloseTo(top.y, 6);
    expect([tableIn("cameras"), tableIn("clear")]).toEqual([TABLE, TABLE]);
    expect(pointedAt(wayTo(0.1, 0.3, w, h, 0, DOWN), tableIn("evening"))[1]).toBeCloseTo(top.y, 6);
  });
});

describe("the head", () => {
  const spectacles = seenOf(lookDevice("spectacles")), [w, h] = SIZES[0], start = { yaw: 0, pitch: DOWN };
  /** A second and a half of a mouse that stays where it is. */
  const after = (x: number, y: number, reach = spectacles, fps = 60) => { let at = start; for (let i = 0; i < 1.5 * fps; i++) at = follow(at, x, y, w, h, reach, 1 / fps); return at; };
  test("rests while the hand is well inside the view, and turns towards it once it isn't", () => {
    expect(after(0, 0)).toEqual(start);
    expect(after(0.08, 0.1)).toEqual(start);
    expect(after(0.4, 0).yaw).toBeLessThan(-0.3);
    expect(after(-0.4, 0).yaw).toBeGreaterThan(0.3);
    expect(after(0, 0.9).pitch).toBeLessThan(DOWN);
  });
  test("turns as far with ten pictures a second as with sixty", () => {
    expect(after(0.4, 0.8, spectacles, 10).yaw).toBeCloseTo(after(0.4, 0.8).yaw, 2);
    let slow = 0, fast = 0;
    for (let i = 0; i < 10; i++) slow = toward(slow, 1, 0.1);
    for (let i = 0; i < 60; i++) fast = toward(fast, 1, 1 / 60);
    expect(slow).toBeCloseTo(fast, 6);
  });
  test("brings both ends of the practice area into every view, and doesn't look past the table", () => {
    for (const [w, h] of SIZES) for (const d of LOOK_DEVICES) {
      const { drawn } = frameOf(w, h, seenOf(d)), half = Math.atan(Math.min(drawn.l, drawn.r)), most = turnFor(w, h, seenOf(d));
      expect(Math.atan2(0.305, AHEAD - 0.18) - most, `${d.id} ${w}`).toBeLessThan(half * 0.95);     // the nearest lamp there can be, at the end
      expect(most).toBeLessThanOrEqual(34 * RAD + 1e-9);
      for (const x of [-1, 1]) { const end = follow({ yaw: 0, pitch: DOWN }, x, 0, w, h, seenOf(d), 9); expect(Math.abs(end.yaw)).toBeLessThanOrEqual(most + 1e-9); }
    }
  });
  test("looks at the middle of the table to set it down, and then where all there is to see is in view", () => {
    for (const [w, h] of SIZES) for (const d of LOOK_DEVICES) {
      const reach = seenOf(d), { drawn } = frameOf(w, h, reach), table = gazeAt("round", w, h, reach), words = gazeAt("choose", w, h, reach);
      expect(Math.tan(gazeAt("place", w, h, reach)) * -AHEAD).toBeCloseTo(EYES - TABLE, 9);
      if (Math.atan(drawn.u) + Math.atan(drawn.d) > 24 * RAD) { expect(table + Math.atan(drawn.u)).toBeGreaterThan(-25 * RAD); expect(table - Math.atan(drawn.d)).toBeLessThan(-46 * RAD); }
      if (Math.atan(drawn.u) + Math.atan(drawn.d) > 36 * RAD) expect(words + Math.atan(drawn.u), d.id).toBeGreaterThan(0);
    }
  });
  test("goes with a finger that drags the picture", () => {
    const at = drag(start, 60, 0, 390, 385, spectacles);
    expect(at.yaw).toBeGreaterThan(0.1);                                                          // to the right, so there's more to see on the left
    expect(drag(start, 9999, 0, 390, 385, spectacles).yaw).toBeCloseTo(turnFor(390, 385, spectacles), 9);
  });
});

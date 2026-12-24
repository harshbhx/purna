// The headset view's sums: where the table and the shelf stand, which way the head points, and what a ray meets.
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { meetsPanel, overPanel } from "@/components/purna/xr/aim";
import { couldBeTable, facingOf, handOf, headingOf, headYawDeg, leftBehind, placeByLook, placeInFront, placeOnSurface, shelfAloft, shelfFrame, Stillness, tableFrame, tablePoint, wrap } from "@/lib/xr-math";

const turn = (deg: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (deg * Math.PI) / 180);
const close = (a: Vector3, b: Vector3) => expect(a.distanceTo(b)).toBeLessThan(1e-6);

describe("Stillness", () => {
  it("counts while the head stays, forgives a small sway, and starts again when it moves or is told to", () => {
    const s = new Stillness();
    expect(s.seconds(10, 0, -0.4)).toBe(0);
    expect(s.seconds(11, 0.05, -0.42)).toBe(1);
    expect(s.seconds(12.5, -0.03, -0.38)).toBe(2.5);
    expect(s.seconds(13, 0.2, -0.4)).toBe(0);       // looked somewhere else
    expect(s.seconds(14, 0.2, -0.4)).toBe(1);
    s.again();                                       // the headset hasn't found a table there yet
    expect(s.seconds(15, 0.2, -0.4)).toBe(0);
    const behind = new Stillness();
    behind.seconds(0, Math.PI - 0.02, 0);
    expect(behind.seconds(1, -Math.PI + 0.02, 0)).toBe(1); // facing backwards, either side of the join
  });
});

describe("headingOf", () => {
  it("is 0 straight ahead and positive when the head turns left", () => {
    expect(headingOf(new Quaternion())).toBeCloseTo(0);
    expect(headingOf(turn(30))).toBeCloseTo(Math.PI / 6);
    expect(headingOf(turn(-45))).toBeCloseTo(-Math.PI / 4);
  });

  it("ignores looking down at the table", () => {
    const down = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.6);
    expect(headingOf(turn(20).multiply(down))).toBeCloseTo((20 * Math.PI) / 180);
  });

  it("still knows the way the face points when looking straight down", () => {
    const straightDown = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
    expect(headingOf(turn(40).multiply(straightDown))).toBeCloseTo((40 * Math.PI) / 180);
  });
});

describe("wrap", () => {
  it("folds any angle into −π..π", () => {
    expect(wrap(0)).toBeCloseTo(0);
    expect(wrap(3 * Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
    expect(wrap(-3 * Math.PI / 2)).toBeCloseTo(Math.PI / 2);
  });
});

describe("placement", () => {
  it("in front: the table's centre is 65 cm ahead and 30 cm below the eyes, the way the head faces", () => {
    const head = new Vector3(0.2, 1.4, -0.1);
    const p = placeInFront(head, turn(90));
    close(tablePoint(p, 0, -30, -65), new Vector3(0.2 - 0.65, 1.1, -0.1));
    // Left on the table is left for the person: x = −35 cm is toward their left hand (+z after a 90° left turn).
    expect(tablePoint(p, -35, -30, -65).z).toBeGreaterThan(-0.1);
  });

  it("on a surface: the table's centre lands on the point found and faces the person", () => {
    const head = new Vector3(0, 1.2, 0);
    const hit = new Vector3(0.5, 0.75, -0.5);
    const p = placeOnSurface(hit, head);
    close(tablePoint(p, 0, -30, -65), hit);
    expect(headYawDeg(turn(-45), p)).toBeCloseTo(0, 0); // the hit is ahead and to the right: looking there is looking at the table
    // A diya nearer the person (u > 0) sits closer to the head than the centre does.
    const near = tablePoint(p, 0, -30, -65 + 15);
    expect(near.distanceTo(head)).toBeLessThan(hit.distanceTo(head));
  });

  it("on a surface right under their chin: further out on the same table, so nothing stands nearer than it should", () => {
    const head = new Vector3(0.1, 1.2, 0);
    for (const down of [0.2, 0.3, 0.42, 0.55, 0.9]) {
      const p = placeOnSurface(new Vector3(0.1, 1.2 - down, -0.26), head), mid = tablePoint(p, 0, -30, -65);
      expect(mid.y).toBeCloseTo(1.2 - down, 6);
      expect(mid.x).toBeCloseTo(0.1, 6);
      expect(tablePoint(p, 0, -30, -65 + 18.5).distanceTo(head), `${down} m down`).toBeGreaterThan(0.499);   // the nearest thing in a round is 18.5 cm this side of the middle
    }
    // A table at a usual distance stays exactly where it was found.
    close(tablePoint(placeOnSurface(new Vector3(0.1, 0.75, -0.55), head), 0, -30, -65), new Vector3(0.1, 0.75, -0.55));
  });

  it("by eye, where the headset can't find the table: the middle goes where they look, so it can be laid on any table", () => {
    const head = new Vector3(0.2, 1.22, -0.1), tip = (deg: number) => turn(20).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (-deg * Math.PI) / 180));
    for (const down of [0.32, 0.4, 0.47, 0.6]) {                        // looking at the middle of a table so far below the eyes
      const p = placeByLook(head, tip((Math.atan2(down, 0.65) * 180) / Math.PI)), mid = tablePoint(p, 0, -30, -65);
      expect(head.y - mid.y).toBeCloseTo(down, 6);
      expect(Math.hypot(mid.x - head.x, mid.z - head.z)).toBeCloseTo(0.65, 6);
      expect(headYawDeg(turn(20), p)).toBeCloseTo(0, 1);
    }
    // Looking level, or at the ceiling, it waits where a high table is; looking into their lap, it stays on this side of the floor.
    for (const deg of [0, -40]) close(tablePoint(placeByLook(head, tip(deg)), 0, -30, -65), tablePoint(placeInFront(head, turn(20)), 0, -30, -65));
    expect(head.y - tablePoint(placeByLook(head, tip(85)), 0, -30, -65).y).toBeCloseTo(0.9, 6);
  });
});

describe("leftBehind", () => {
  it("knows when someone who opened the evening room standing has sat down, and lets them lean in for a look", () => {
    const standing = placeInFront(new Vector3(0, 1.62, 0), turn(0)), at = (x: number, y: number, z: number, deg = 0) => leftBehind(standing, new Vector3(x, y, z), turn(deg), 0.25, 0.6);
    expect(at(0, 1.18, 0.1)).toBe(true);           // sat down
    expect(at(0.7, 1.6, 0)).toBe(true);            // moved to the next chair
    expect(at(0, 1.48, -0.3)).toBe(false);         // leans over the table
    expect(at(0, 1.62, 0, 90)).toBe(false);        // looks out of the window
    expect(leftBehind(standing, new Vector3(0, 1.62, 0), turn(40), 0.12, 0.3, 25)).toBe(true);   // a round begins, and they face another way
  });
});

describe("headYawDeg", () => {
  it("is the turn from the table's direction in degrees, positive to the left", () => {
    const p = placeInFront(new Vector3(), turn(10));
    expect(headYawDeg(turn(10), p)).toBe(0);
    expect(headYawDeg(turn(40), p)).toBeCloseTo(30);
    expect(headYawDeg(turn(-20), p)).toBeCloseTo(-30);
    expect(headYawDeg(turn(200), p)).toBeCloseTo(-170); // the short way round
  });
});

describe("handOf", () => {
  it("maps WebXR handedness to the engine's hands", () => {
    expect(handOf("left")).toBe("L");
    expect(handOf("right")).toBe("R");
    expect(handOf("none")).toBeUndefined();
    expect(handOf(undefined)).toBeUndefined();
  });
});

describe("couldBeTable", () => {
  const head = new Vector3(0, 1.2, 0);
  it("is a surface in front of the person, within reach, below their eyes and above the floor", () => {
    expect(couldBeTable(new Vector3(0, 0.75, -0.6), head)).toBe(true);
    expect(couldBeTable(new Vector3(0, 0, -0.6), head)).toBe(false);     // the floor
    expect(couldBeTable(new Vector3(0, 0.75, -2.5), head)).toBe(false);  // a table across the room
    expect(couldBeTable(new Vector3(0, 1.15, -0.6), head)).toBe(false);  // a shelf at eye level
  });
});

describe("the shelf", () => {
  const degrees = (rad: number) => (rad * 180) / Math.PI;
  /** Where a point of the shelf is, seen from the eyes: how far, how far below straight ahead, and to which side. */
  const seen = (f: Matrix4, eye: Vector3, x: number, y: number) => { const p = new Vector3(x, y, 0).applyMatrix4(f).sub(eye); return { far: p.length(), down: degrees(Math.atan2(-p.y, Math.hypot(p.x, p.z))), side: p.x }; };

  it("stands on the far edge of the table, about a metre away and a little below eye level, whatever the table", () => {
    for (const [down, along] of [[0.3, 0.65], [0.45, 0.65], [0.5, 0.5], [0.42, 0.8]]) {
      const head = new Vector3(0, 1.2, 0), p = placeOnSurface(new Vector3(0, 1.2 - down, -along), head), eye = head.clone().multiplyScalar(100), f = shelfFrame(eye, p, 25);
      const mid = seen(f, eye, 0, 12.5), foot = seen(f, eye, 0, 0);
      expect(mid.far).toBeGreaterThan(92);
      expect(mid.far).toBeLessThan(122);
      expect(mid.down).toBeGreaterThan(6);
      expect(mid.down).toBeLessThan(19);
      expect(foot.down).toBeLessThan(25);
      // Never through the table's top.
      expect(new Vector3(0, 0, 0).applyMatrix4(f).y).toBeGreaterThan((1.2 - down) * 100);
    }
  });
  it("faces the eyes, so its words aren't slanted", () => {
    const head = new Vector3(0.1, 1.25, 0.05), eye = head.clone().multiplyScalar(100), f = shelfFrame(eye, placeOnSurface(new Vector3(0.4, 0.8, -0.5), head), 25);
    const out = new Vector3().setFromMatrixColumn(f, 2).normalize(), mid = new Vector3(0, 12.5, 0).applyMatrix4(f);
    expect(degrees(out.angleTo(eye.clone().sub(mid)))).toBeLessThan(2);
    expect(new Vector3().setFromMatrixColumn(f, 0).y).toBeCloseTo(0, 9);  // and level
  });
  it("grows with its distance, so everything on it keeps its size in degrees", () => {
    const head = new Vector3(0, 1.2, 0), eye = head.clone().multiplyScalar(100);
    for (const along of [0.65, 0.85, 1.05]) {
      const f = shelfFrame(eye, placeOnSurface(new Vector3(0, 0.78, -along), head), 25), l = new Vector3(-10, 12, 0).applyMatrix4(f).sub(eye), r = new Vector3(10, 12, 0).applyMatrix4(f).sub(eye);
      expect(degrees(l.angleTo(r))).toBeCloseTo(11.4, 0);
    }
  });
  it("before there's a table, hangs in front of the person the way they face", () => {
    const eye = new Vector3(0, 120, 0), f = shelfFrame(eye, null, 12, Math.PI / 2), p = new Vector3(0, 6, 0).applyMatrix4(f).sub(eye);
    expect(p.x).toBeCloseTo(-98, 0);
    expect(p.y).toBeCloseTo(-17, 0);
  });
  it("in bed, hangs a metre away where they look, facing them and the right way up for them, even flat on their back", () => {
    for (const up of [15, 35, 60, 80, 90, 97]) {
      const q = new Quaternion().setFromEuler(new Euler((up * Math.PI) / 180, 0.6, 0, "YXZ")), axis = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(q), ahead = axis(0, 0, -1);
      const eye = new Vector3(20, 80, 5), f = shelfAloft(eye, facingOf(q), Math.asin(ahead.y), 24), mid = new Vector3(0, 12, 0).applyMatrix4(f).sub(eye);
      expect(mid.length(), `${up}`).toBeCloseTo(100, 5);
      expect(degrees(mid.angleTo(ahead)), `${up}`).toBeLessThan(18);
      expect(degrees(mid.negate().angleTo(new Vector3().setFromMatrixColumn(f, 2))), `${up}`).toBeLessThan(1);
      expect(new Vector3().setFromMatrixColumn(f, 0).dot(axis(1, 0, 0)), `${up}`).toBeGreaterThan(0.99);
      expect(new Vector3().setFromMatrixColumn(f, 1).dot(axis(0, 1, 0)), `${up}`).toBeGreaterThan(0.94);
    }
  });
});

describe("tableFrame", () => {
  it("is the table's middle on its surface, in room centimetres", () => {
    const head = new Vector3(0.2, 1.4, -0.1), p = placeInFront(head, turn(30)), f = tableFrame(p);
    for (const [x, y, z] of [[0, 0, 0], [-20, 3, 11]]) close(new Vector3(x, y, z).applyMatrix4(f).multiplyScalar(0.01), tablePoint(p, x, -30 + y, -65 + z));
  });
});

describe("what a ray meets", () => {
  const o = new Vector3(0, 0, 0), ahead = new Vector3(0, 0, -1), f = new Matrix4().makeTranslation(0, 0, -100);
  it("a button: only over its face", () => {
    expect(meetsPanel(o, ahead, f, 0, 0, 0, 8, 4)).toBeCloseTo(100);
    expect(meetsPanel(o, ahead, f, 7, 3, 0, 8, 4)).toBeCloseTo(100);
    expect(meetsPanel(o, ahead, f, 9, 0, 0, 8, 4)).toBe(-1);
    expect(meetsPanel(o, new Vector3(0, 0, 1), f, 0, 0, 0, 8, 4)).toBe(-1);
    const bigger = new Matrix4().makeScale(1.5, 1.5, 1.5).setPosition(0, 0, -100);
    expect(meetsPanel(o, ahead, bigger, 5, 0, 0, 8, 4)).toBeCloseTo(100);  // half its width is 12 cm now
    expect(meetsPanel(o, ahead, bigger, 9, 0, 0, 8, 4)).toBe(-1);
  });
  it("a fingertip: how far in front of the button, and negative once it's through", () => {
    expect(overPanel(new Vector3(0, 0, -98), f, 0, 0, 0, 8, 4)).toBeCloseTo(2);
    expect(overPanel(new Vector3(0, 0, -100.5), f, 0, 0, 0, 8, 4)).toBeCloseTo(-0.5);
    expect(overPanel(new Vector3(20, 0, -98), f, 0, 0, 0, 8, 4)).toBe(Infinity);
  });
});

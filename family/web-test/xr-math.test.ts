// The headset view's placement and head-yaw maths.
import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { handOf, headingOf, headYawDeg, placeInFront, placeOnSurface, tablePoint, wrap } from "@/lib/xr-math";

const turn = (deg: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (deg * Math.PI) / 180);
const close = (a: Vector3, b: Vector3) => expect(a.distanceTo(b)).toBeLessThan(1e-6);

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

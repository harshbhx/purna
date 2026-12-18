// Where the table goes in a headset, and which way the head points relative to it. Pure maths on three.js vectors, so
// the headset view and its tests agree. The table group works in centimetres (as Assets/Scripts/Core does) with its
// origin at the eyes: the table's centre is 30 cm below and 65 cm ahead of that origin (NEAR_FIELD).
import { Matrix4, Quaternion, Vector3 } from "three";
import { NEAR_FIELD } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** Where the table's origin sits in the headset's space (metres) and the way it faces (radians about +y). */
export interface Placement {
  origin: Vector3;
  yaw: number;
}

const CM = 0.01;
const UP = new Vector3(0, 1, 0);

/** The compass heading of a pose's forward direction (radians, 0 = straight ahead along −z, positive = turned left). */
export function headingOf(q: Quaternion): number {
  const f = new Vector3(0, 0, -1).applyQuaternion(q);
  if (Math.hypot(f.x, f.z) < 1e-6) {
    // Looking straight up or down: use the head's own "up" to say which way the face is turned.
    const u = new Vector3(0, 1, 0).applyQuaternion(q).multiplyScalar(f.y > 0 ? -1 : 1);
    return Math.atan2(-u.x, -u.z);
  }
  return Math.atan2(-f.x, -f.z);
}

/** An angle folded into −π..π. */
export function wrap(a: number): number {
  const t = (a + Math.PI) % (2 * Math.PI);
  return (t < 0 ? t + 2 * Math.PI : t) - Math.PI;
}

/** The table set where the head is, facing where it looks: centre 65 cm ahead and 30 cm below the eyes. */
export function placeInFront(head: Vector3, q: Quaternion): Placement {
  return { origin: head.clone(), yaw: headingOf(q) };
}

/** The table set on a real surface: its centre on the point found, facing the person. */
export function placeOnSurface(hit: Vector3, head: Vector3): Placement {
  const dx = hit.x - head.x, dz = hit.z - head.z;
  const yaw = Math.hypot(dx, dz) < 1e-6 ? 0 : Math.atan2(-dx, -dz);
  const centre = new Vector3(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ).multiplyScalar(CM).applyAxisAngle(UP, yaw);
  return { origin: hit.clone().sub(centre), yaw };
}

/** The table group's matrix: origin, turn, and centimetres to metres. */
export function tableMatrix(p: Placement): Matrix4 {
  return new Matrix4().compose(p.origin, new Quaternion().setFromAxisAngle(UP, p.yaw), new Vector3(CM, CM, CM));
}

/** A point given in the table's centimetres, in the headset's space (metres). */
export function tablePoint(p: Placement, xCm: number, yCm: number, zCm: number): Vector3 {
  return new Vector3(xCm, yCm, zCm).applyMatrix4(tableMatrix(p));
}

/** Head yaw for the engine: degrees from straight at the table, positive when the head turns left. */
export function headYawDeg(q: Quaternion, p: Placement): number {
  const d = (wrap(headingOf(q) - p.yaw) * 180) / Math.PI;
  return Math.round(d * 10) / 10 + 0;
}

/** Which hand made a select, in the engine's terms. */
export function handOf(handedness: string | undefined): "L" | "R" | undefined {
  return handedness === "left" ? "L" : handedness === "right" ? "R" : undefined;
}

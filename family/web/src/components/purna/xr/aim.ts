// What a ray meets: a pill, or a thing on the table. Plain sums in room centimetres, with nothing made anew each frame.
import type { Matrix4, Vector3 } from "three";

/** How far along a ray (from `o`, one unit long in `d`) it meets a ball, or -1. */
export function meetsBall(o: Vector3, d: Vector3, x: number, y: number, z: number, r: number): number {
  const ax = x - o.x, ay = y - o.y, az = z - o.z, along = ax * d.x + ay * d.y + az * d.z;
  const off = ax * ax + ay * ay + az * az - along * along, room = r * r - off;
  return room < 0 || along < 0 ? -1 : Math.max(0, along - Math.sqrt(room));
}

/** How far to the side of a ray a point lies, as the ray sees it: the width of the gap over the way there. */
export function aside(o: Vector3, d: Vector3, x: number, y: number, z: number): number {
  const ax = x - o.x, ay = y - o.y, az = z - o.z, along = ax * d.x + ay * d.y + az * d.z;
  return along <= 0 ? Infinity : Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - along * along)) / along;
}

/** The one thing on the table that a ray means. A hand held low sends its ray over nearer things on the way to the one it's
 *  aimed at, so the first one it meets isn't it: the one whose middle it passes closest to is. */
export class Meant {
  id = ""; far = Infinity;
  private best = Infinity;
  again() { this.id = ""; this.far = this.best = Infinity; }
  try(id: string, o: Vector3, d: Vector3, x: number, y: number, z: number, r: number) {
    const far = meetsBall(o, d, x, y, z, r);
    if (far < 0) return;
    const off = aside(o, d, x, y, z);
    if (off < this.best) { this.best = off; this.id = id; this.far = far; }
  }
}

/** How far along a ray it meets a rectangle lying in a frame (its middle at x, y, z; half its size hw, hh), or -1. */
export function meetsPanel(o: Vector3, d: Vector3, f: Matrix4, x: number, y: number, z: number, hw: number, hh: number): number {
  const e = f.elements;
  const px = e[0] * x + e[4] * y + e[8] * z + e[12] - o.x, py = e[1] * x + e[5] * y + e[9] * z + e[13] - o.y, pz = e[2] * x + e[6] * y + e[10] * z + e[14] - o.z;
  const facing = d.x * e[8] + d.y * e[9] + d.z * e[10];
  if (Math.abs(facing) < 1e-6) return -1;
  const t = (px * e[8] + py * e[9] + pz * e[10]) / facing;
  if (t < 0) return -1;
  const qx = d.x * t - px, qy = d.y * t - py, qz = d.z * t - pz, k = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
  const across = (qx * e[0] + qy * e[1] + qz * e[2]) / k, up = (qx * e[4] + qy * e[5] + qz * e[6]) / k;
  return Math.abs(across) <= hw && Math.abs(up) <= hh ? t : -1;
}

/** How far a point is from a rectangle's face, and whether it's over it: for a fingertip. Negative once it's through. */
export function overPanel(p: Vector3, f: Matrix4, x: number, y: number, z: number, hw: number, hh: number): number {
  const e = f.elements, k = Math.hypot(e[0], e[1], e[2]);
  const qx = p.x - (e[0] * x + e[4] * y + e[8] * z + e[12]), qy = p.y - (e[1] * x + e[5] * y + e[9] * z + e[13]), qz = p.z - (e[2] * x + e[6] * y + e[10] * z + e[14]);
  const across = (qx * e[0] + qy * e[1] + qz * e[2]) / (k * k), up = (qx * e[4] + qy * e[5] + qz * e[6]) / (k * k);
  return Math.abs(across) <= hw && Math.abs(up) <= hh ? (qx * e[8] + qy * e[9] + qz * e[10]) / k : Infinity;
}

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

/** How long the head has stayed on one place: a small sway doesn't count as moving. */
export class Stillness {
  private at: { yaw: number; pitch: number; since: number } | null = null;
  /** Seconds since it came to rest where it is now (angles in radians). */
  seconds(t: number, yaw: number, pitch: number): number {
    const a = this.at;
    if (a && Math.hypot(wrap(yaw - a.yaw), pitch - a.pitch) <= 0.07) return t - a.since;
    this.at = { yaw, pitch, since: t };
    return 0;
  }
  /** Starts counting afresh. */
  again() { this.at = null; }
}

/** The table set where the head is, facing where it looks: centre 65 cm ahead and 30 cm below the eyes. */
export function placeInFront(head: Vector3, q: Quaternion): Placement {
  return { origin: head.clone(), yaw: headingOf(q) };
}

/** How far below someone's eyes a table can be: a high one in front of someone sitting, a low one in front of someone standing (m). */
const HIGHEST = 0.3, LOWEST = 0.9;
/** Their own table, where the headset can't say how high it is. They do, by looking at it: the middle goes where they look, 65 cm
 *  ahead. Without this it would hang where a high table is, over the real one, and nothing they did could bring it down. */
export function placeByLook(head: Vector3, q: Quaternion): Placement {
  const p = placeInFront(head, q), f = new Vector3(0, 0, -1).applyQuaternion(q), down = (-f.y / Math.max(1e-3, Math.hypot(f.x, f.z))) * -NEAR_FIELD.centerZ * CM;
  p.origin.y -= Math.min(LOWEST, Math.max(HIGHEST, down)) + NEAR_FIELD.centerY * CM;
  return p;
}

/** A phone is held over the table and pointed down at it, often steeply. The middle goes where it points, and this far ahead of it at the
 *  least (m): so none of the table is behind it, and the middle is in its picture even when it points straight down. */
const AHEAD = 0.25;
/** How far over a table a phone is held, where it can't tell by itself; and how far ahead of it the middle may be at the most (m). */
const OVER = 0.4, REACH = 0.9;
/** Which way a phone faces: pointed down, the top of it tells that better than its camera does. */
export function heldTo(q: Quaternion): number {
  const f = new Vector3(0, 0, -1).applyQuaternion(q), top = new Vector3(0, 1, 0).applyQuaternion(q);
  return f.y < 0 ? Math.atan2(-(f.x + top.x), -(f.z + top.z)) : headingOf(q);
}
/** The same as placeByLook, by a phone that found no surface: a dark room, a bare white table, a glass one. */
export function placeByPhone(phone: Vector3, q: Quaternion): Placement {
  const f = new Vector3(0, 0, -1).applyQuaternion(q), yaw = heldTo(q), away = Math.min(REACH, Math.max(AHEAD, (OVER * Math.hypot(f.x, f.z)) / Math.max(1e-3, -f.y))) + NEAR_FIELD.centerZ * CM;
  return { origin: new Vector3(phone.x - Math.sin(yaw) * away, phone.y - OVER - NEAR_FIELD.centerY * CM, phone.z - Math.cos(yaw) * away), yaw };
}

/** Nothing to look at comes nearer than this (m, docs/02-DESIGN.md §9), and no table's middle nearer than an elbow. */
const NEAREST = 0.5, ELBOW = 0.4;
/** How far ahead the middle has to be for that, on a table so far below the eyes: the nearest things stand this side of it. */
const farEnough = (down: number): number => Math.max(ELBOW, (NEAR_FIELD.depth / 2 - NEAR_FIELD.marginCm) * CM + Math.sqrt(Math.max(0, NEAREST ** 2 - down ** 2)));
/** The table set on a real surface: its centre on the point found, facing the person. `held`: it's a phone, and this is the way it faces
 *  (heldTo), because a point right under it doesn't say. */
export function placeOnSurface(hit: Vector3, head: Vector3, held?: number): Placement {
  const dx = hit.x - head.x, dz = hit.z - head.z, away = Math.hypot(dx, dz);
  const yaw = away < (held === undefined ? 1e-6 : AHEAD) ? held ?? 0 : Math.atan2(-dx, -dz);
  const centre = new Vector3(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ).multiplyScalar(CM).applyAxisAngle(UP, yaw), out = Math.max(0, (held === undefined ? farEnough(head.y - hit.y) : AHEAD) - away);
  return { origin: hit.clone().add(new Vector3(-Math.sin(yaw) * out, 0, -Math.cos(yaw) * out)).sub(centre), yaw };
}

/** How high a surface is, by the last measures of it (m, the newest last). A headset that works surfaces out from what its cameras see
 *  is a centimetre or two off, one way and then the other, and lamps that hang that far over a table don't stand on it. So it's the
 *  middle one of those that go with the newest. Three in a row are another table; one or two were the rim of a cup. */
export function levelOf(heights: readonly number[]): number {
  const now = heights[heights.length - 1], near = (y: number) => Math.abs(y - now) < 0.05, of = (heights.slice(-3).every(near) ? heights.filter(near) : [...heights]).sort((a, b) => a - b);
  return of[(of.length - 1) >> 1];
}

/** Whether someone isn't where the evening table was set for any more: they sat down or stood up, moved over, or (when `deg` is
 *  given) turned away from it. Lengths in metres. */
export function leftBehind(p: Placement, head: Vector3, q: Quaternion, up: number, across: number, deg = Infinity): boolean {
  return Math.abs(head.y - p.origin.y) > up || Math.hypot(head.x - p.origin.x, head.z - p.origin.z) > across || Math.abs(headYawDeg(q, p)) > deg;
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

/** Whether a surface could be the table in front of someone: within reach, and below their eyes but above the floor. Right under
 *  somebody's eyes is their lap. A phone is `held` over the table itself, and pointed down at it as steeply as they like. */
export function couldBeTable(hit: Vector3, head: Vector3, held = false): boolean {
  const away = Math.hypot(hit.x - head.x, hit.z - head.z), down = head.y - hit.y;
  return away > (held ? -1 : 0.25) && away < 1.4 && down > (held ? 0.1 : 0.18) && down < 0.95;
}

/** How far away the shelf of words stands (cm), at least, and how far below straight ahead its foot may be (radians). */
const SHELF = { near: 92, behind: 31.5, foot: (24 * Math.PI) / 180, lean: (26 * Math.PI) / 180 };

/**
 * Where the shelf stands, in room centimetres: at the far edge of the table, turned to face the eyes and leaning back to
 * meet them. The frame's origin is the middle of its lower edge, x is right, y is up along it and z comes out of it. It's
 * scaled so that things keep their size in degrees when the table is nearer or further than usual. `raise`: how far above
 * the table it hangs, when something tall stands in front of it. Without a table yet, it hangs a little below eye level.
 */
export function shelfFrame(eye: Vector3, table: Placement | null, height: number, facing = 0, raise = 0): Matrix4 {
  const yaw = table ? table.yaw : facing, fx = -Math.sin(yaw), fz = -Math.cos(yaw), foot = new Vector3();
  if (table) {
    const c = new Vector3(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ).applyAxisAngle(UP, yaw).addScaledVector(table.origin, 1 / CM);
    const along = (c.x - eye.x) * fx + (c.z - eye.z) * fz, far = Math.max(SHELF.near, along + SHELF.behind);
    foot.set(c.x + fx * (far - along), Math.max(c.y + 1.2 + raise, eye.y - far * Math.tan(SHELF.foot)), c.z + fz * (far - along));
  } else foot.set(eye.x + fx * 97, eye.y - 17 - height / 2, eye.z + fz * 97);
  const out = new Vector3(eye.x - foot.x, 0, eye.z - foot.z).normalize(), flat = Math.hypot(eye.x - foot.x, eye.z - foot.z);
  const lean = Math.min(SHELF.lean, Math.max(0, Math.atan2(eye.y - foot.y - height / 2, flat))), c = Math.cos(lean), s = Math.sin(lean);
  const y = UP.clone().multiplyScalar(c).addScaledVector(out, -s), z = out.multiplyScalar(c).addScaledVector(UP, s), x = new Vector3().crossVectors(y, z);
  const k = Math.min(1.7, Math.max(0.9, Math.hypot(flat, eye.y - foot.y - height / 2) / 100));
  return new Matrix4().makeBasis(x.multiplyScalar(k), y.multiplyScalar(k), z.multiplyScalar(k)).setPosition(foot);
}

/** The most it hangs up from level, above somebody who lies flat (radians). */
const OVERHEAD = 1.4;
/**
 * The shelf for somebody who leans so far back, in bed or in a deep chair, that the far edge of the table is out of their view: a
 * metre away, with its middle `up` from level (radians), facing their eyes. The frame is like shelfFrame's.
 */
export function shelfAloft(eye: Vector3, facing: number, up: number, height: number): Matrix4 {
  const at = Math.min(OVERHEAD, up), z = new Vector3(Math.sin(facing) * Math.cos(at), -Math.sin(at), Math.cos(facing) * Math.cos(at)), x = new Vector3().crossVectors(UP, z).normalize(), y = new Vector3().crossVectors(z, x);
  return new Matrix4().makeBasis(x, y, z).setPosition(eye.clone().addScaledVector(z, -100).addScaledVector(y, -height / 2));
}
/** Which way somebody faces who may be lying back: looking nearly straight up, the top of their head tells it better than their look. */
export function facingOf(q: Quaternion): number {
  const f = new Vector3(0, 0, -1).applyQuaternion(q);
  if (f.y < 0.9) return headingOf(q);
  const top = new Vector3(0, 1, 0).applyQuaternion(q);
  return Math.atan2(top.x, top.z);
}

/** The table's own frame in room centimetres: its middle on the surface, x right, y up, z toward the person. */
export function tableFrame(p: Placement): Matrix4 {
  return new Matrix4().compose(p.origin.clone().multiplyScalar(1 / CM), new Quaternion().setFromAxisAngle(UP, p.yaw), new Vector3(1, 1, 1))
    .multiply(new Matrix4().makeTranslation(NEAR_FIELD.centerX, NEAR_FIELD.centerY, NEAR_FIELD.centerZ));
}

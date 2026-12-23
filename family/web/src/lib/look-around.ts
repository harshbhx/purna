// Looking round on /look, as numbers: how the picture of a headset's view fits on the page, where the head turns to when
// somebody moves the mouse, and what they point at. The same scale for every headset, so a narrow view looks narrow.
import type { Reach } from "./look-devices";

/** How much of the room the page shows from its middle to its top: about 31 degrees (a tangent). Sideways it's whatever fits. */
export const UP = 0.6;
/** The eyes are this high, and the top of the table (metres); and the table's middle is this far ahead. Somebody sitting. */
export const EYES = 1.2, TABLE = 0.75, AHEAD = 0.65;
/** How far the table goes: half its width, and its near and its far edge (metres from the eyes). */
export const TOP = { wide: 0.86, near: -0.24, far: -1.12 };
/** They look down at the table a little (radians). */
export const DOWN = -0.4;

const RAD = Math.PI / 180, tan = (deg: number) => Math.tan(deg * RAD);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface Frame {
  /** Where the headset's view lies on the page's picture, in its own pixels; it can reach past the edges. */
  left: number; top: number; width: number; height: number;
  /** The part of it that's on the page, which is what has to be drawn: from its edges out from straight ahead, as tangents. */
  drawn: { l: number; r: number; u: number; d: number }; at: { left: number; top: number; width: number; height: number };
}
/** `w`, `h`: the size of the picture on the page. `reach`: what the headset shows, in degrees. */
export function frameOf(w: number, h: number, reach: Reach): Frame {
  const k = h / 2 / UP, side = w / 2 / k, l = tan(reach.left), r = tan(reach.right), u = tan(reach.up), d = tan(reach.down);
  const c = { l: Math.min(l, side), r: Math.min(r, side), u: Math.min(u, UP), d: Math.min(d, UP) };
  return {
    left: w / 2 - l * k, top: h / 2 - u * k, width: (l + r) * k, height: (u + d) * k,
    drawn: c, at: { left: w / 2 - c.l * k, top: h / 2 - c.u * k, width: (c.l + c.r) * k, height: (c.u + c.d) * k },
  };
}

/** How far the head may turn to each side (radians): both ends of the practice area have to come well into the view, so the
 *  narrower that is, the further. */
export function turnFor(w: number, h: number, reach: Reach): number {
  const { drawn } = frameOf(w, h, reach), half = Math.atan(Math.min(drawn.l, drawn.r));
  return clamp(40 * RAD - 0.7 * half, 10 * RAD, 34 * RAD);
}

/** What there is to see at a moment of a sitting, from its top to its bottom, in degrees over the horizon: the words with what's
 *  on the table under them, or the whole of the practice area. */
const WORDS = [1, -34], WHOLE = [-24, -46.5];
/** Where people look when a new screen comes. While the table is being found, at the middle of it. Then a little down, and in a
 *  low view just as far as it takes for all there is to see to be in it. */
export function gazeAt(screen: string, w: number, h: number, reach: Reach): number {
  if (screen === "place") return -Math.atan((EYES - TABLE) / AHEAD);
  const { drawn: d } = frameOf(w, h, reach), [top, bottom] = (screen === "round" ? WHOLE : WORDS).map((x) => x * RAD), low = top - Math.atan(d.u), high = bottom + Math.atan(d.d);
  return clamp(low > high ? (low + high) / 2 : clamp(DOWN, low, high), LOW, HIGH);
}

export interface Head { yaw: number; pitch: number }
/** How low and how high it goes: the edge of the table that's nearest, and the words over its far one (radians). */
const LOW = -0.66, HIGH = -0.2;
/** It stays still while what they point at is within this much of the view, barely turns while it's still in it, and quickly once
 *  it's past the edge (radians a second). */
const CALM = 0.72, QUICK = 0.75;
/** The head follows the hand, the way it does when somebody reaches for something: it rests while what they point at is well
 *  inside the view, and turns that way when it isn't. (x, y): the mouse, each from -1 at the left or the top to 1. */
export function follow(head: Head, x: number, y: number, w: number, h: number, reach: Reach, dt: number): Head {
  const { drawn: d } = frameOf(w, h, reach), most = turnFor(w, h, reach), a = ((x * w) / h) * UP, b = y * UP;
  const pull = (v: number, edge: number) => { const m = Math.atan(edge); return Math.sign(v) * clamp((Math.atan(Math.abs(v)) - m * CALM) / (m * 0.5), 0, 1) ** 2; };
  return { yaw: clamp(head.yaw - pull(a, a < 0 ? d.l : d.r) * QUICK * dt, -most, most), pitch: clamp(head.pitch - pull(b, b < 0 ? d.u : d.d) * QUICK * 0.6 * dt, LOW, HIGH) };
}
/** A finger drags the picture along: this many of the page's points, to the right and down. */
export function drag(head: Head, dx: number, dy: number, w: number, h: number, reach: Reach): Head {
  const k = h / 2 / UP, most = turnFor(w, h, reach);
  return { yaw: clamp(head.yaw + dx / k, -most, most), pitch: clamp(head.pitch + dy / k, LOW, HIGH) };
}

export type V3 = [number, number, number];
/** The way a point of the page's picture lies from the eyes, for a head turned that way. */
export function wayTo(x: number, y: number, w: number, h: number, yaw: number, pitch: number): V3 {
  const a = ((x * w) / h) * UP, b = -y * UP, cp = Math.cos(pitch), sp = Math.sin(pitch), up = b * cp + sp, ahead = b * sp - cp, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const v: V3 = [a * cy + ahead * sy, up, -a * sy + ahead * cy], n = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
}
/** How high the table stands: the one in the photo, or Purna's own in the evening room, which it sets 30 cm below the eyes
 *  (xr-math.ts). The hand isn't where the eyes are, so a place that's off by that much would be missed. */
export const tableIn = (room: "cameras" | "clear" | "evening") => (room === "evening" ? EYES - 0.3 : TABLE);
/** What's meant there: the place on the table, or in front of the words that stand at its far edge (metres, in the room). */
export function pointedAt(way: V3, table = TABLE): V3 {
  const FAR = TOP.far + 0.15, down = way[1] < -0.02 ? (table - EYES) / way[1] : Infinity, far = way[2] < -0.02 ? FAR / way[2] : Infinity, k = Math.min(down, far, 2.4);
  return [way[0] * k, EYES + way[1] * k, way[2] * k];
}
/** Follows softly: the same after a second however many pictures that took. */
export const toward = (now: number, to: number, dt: number, quick = 7) => now + (to - now) * (1 - Math.exp(-dt * quick));

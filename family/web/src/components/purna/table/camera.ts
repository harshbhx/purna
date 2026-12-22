// Where you sit. Turning your head swings the camera along the table; it never moves by itself. Centimetres, with the
// middle of the table at the origin, x to the right and z toward you.
export interface Camera {
  eye: [number, number, number];
  /** Which way is right and up on the screen, in the room. */
  right: [number, number, number]; up: [number, number, number];
  /** World to screen (column-major), and back. */
  vp: Float32Array;
  inverse: Float32Array;
  /** Half the table's width that's comfortably in view, as a share of half the screen (over 1: the whole screen is). */
  window: number;
  /** The whole screen's angle from side to side, in degrees. */
  hfov: number;
}

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;

/** How much of the table is in view at once: what see-through glasses show at this distance (docs/02-DESIGN.md §2). */
export const VIEW_CM = 37;

/**
 * The camera for a screen of this shape, looking at `cx` cm along the table. Upright phones look down more steeply, so
 * the lamps spread over the screen and stay big enough for a thumb. `above` (0..1) lifts it to look straight down, for
 * the replay at the end. `lean`: how far the eyes have moved with the head (cm to the right, and up), which is what makes
 * near lamps slide past far ones, as they do on a real table.
 */
export function camera(aspect: number, cx: number, above = 0, lean: readonly [number, number] = [0, 0]): Camera {
  const wide = Math.min(1, Math.max(0, (aspect - 0.6) / 0.75));
  const h = mixed(mixed(54, 37, wide), 104, above), d = mixed(mixed(56, 60, wide), 1.5, above), aim = mixed(mixed(1.5, 2.5, wide), 0, above);
  // Looking along the table is mostly a slide and a little a turn: a full turn would tilt the whole room on a flat screen.
  const eye: V3 = [mixed(cx * 0.74 + lean[0], 0, above), h + lean[1] * (1 - above), d], target: V3 = [mixed(cx, 0, above), 0, aim];
  const far = Math.hypot(h, d - aim);
  // Wide enough for the window of the glasses; tall enough for the whole depth of the table.
  const tx = mixed((VIEW_CM / 2 + 0.5) / far, 41 / far, above), ty = Math.max(tx / aspect, mixed(Math.tan((mixed(13, 15.4, wide) * Math.PI) / 180), 29 / far, above));
  const fx = ty * aspect;
  const f = unit(sub(target, eye)), r = unit(cross(f, [0, above > 0.98 ? 0 : 1, above > 0.98 ? -1 : 0])), u = cross(r, f);
  const n = 4, fz = 400, a = (fz + n) / (n - fz), b = (2 * fz * n) / (n - fz);
  const vp = new Float32Array(16);
  const rows = [r, u, f];
  for (let c = 0; c < 3; c++) {
    vp[c * 4] = rows[0][c] / fx;
    vp[c * 4 + 1] = rows[1][c] / ty;
    vp[c * 4 + 2] = -a * rows[2][c];
    vp[c * 4 + 3] = rows[2][c];
  }
  vp[12] = -dot(r, eye) / fx;
  vp[13] = -dot(u, eye) / ty;
  vp[14] = a * dot(f, eye) + b;
  vp[15] = -dot(f, eye);
  return { eye, right: r, up: u, vp, inverse: invert(vp), window: tx / fx, hfov: (2 * Math.atan(fx) * 180) / Math.PI };
}

/** A point on the screen: x and y from -1 to 1, and its distance (negative: behind you). */
export function project(vp: Float32Array, x: number, y: number, z: number): { x: number; y: number; w: number } {
  const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  return { x: (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, y: (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w, w };
}

function invert(m: Float32Array): Float32Array {
  const o = new Float32Array(16), s: number[] = [], c: number[] = [];
  const at = (r: number, k: number) => m[k * 4 + r];
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  for (const [i, j] of pairs) { s.push(at(0, i) * at(1, j) - at(1, i) * at(0, j)); c.push(at(2, i) * at(3, j) - at(3, i) * at(2, j)); }
  const det = s[0] * c[5] - s[1] * c[4] + s[2] * c[3] + s[3] * c[2] - s[4] * c[1] + s[5] * c[0], k = 1 / det;
  const set = (r: number, col: number, v: number) => { o[col * 4 + r] = v * k; };
  set(0, 0, at(1, 1) * c[5] - at(1, 2) * c[4] + at(1, 3) * c[3]); set(0, 1, -at(0, 1) * c[5] + at(0, 2) * c[4] - at(0, 3) * c[3]);
  set(0, 2, at(3, 1) * s[5] - at(3, 2) * s[4] + at(3, 3) * s[3]); set(0, 3, -at(2, 1) * s[5] + at(2, 2) * s[4] - at(2, 3) * s[3]);
  set(1, 0, -at(1, 0) * c[5] + at(1, 2) * c[2] - at(1, 3) * c[1]); set(1, 1, at(0, 0) * c[5] - at(0, 2) * c[2] + at(0, 3) * c[1]);
  set(1, 2, -at(3, 0) * s[5] + at(3, 2) * s[2] - at(3, 3) * s[1]); set(1, 3, at(2, 0) * s[5] - at(2, 2) * s[2] + at(2, 3) * s[1]);
  set(2, 0, at(1, 0) * c[4] - at(1, 1) * c[2] + at(1, 3) * c[0]); set(2, 1, -at(0, 0) * c[4] + at(0, 1) * c[2] - at(0, 3) * c[0]);
  set(2, 2, at(3, 0) * s[4] - at(3, 1) * s[2] + at(3, 3) * s[0]); set(2, 3, -at(2, 0) * s[4] + at(2, 1) * s[2] - at(2, 3) * s[0]);
  set(3, 0, -at(1, 0) * c[3] + at(1, 1) * c[1] - at(1, 2) * c[0]); set(3, 1, at(0, 0) * c[3] - at(0, 1) * c[1] + at(0, 2) * c[0]);
  set(3, 2, -at(3, 0) * s[3] + at(3, 1) * s[1] - at(3, 2) * s[0]); set(3, 3, at(2, 0) * s[3] - at(2, 1) * s[1] + at(2, 2) * s[0]);
  return o;
}

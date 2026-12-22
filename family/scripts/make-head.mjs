// Draws the head that stands in front of Chrome's stand-in camera in e2e/head.spec.ts: made of a few round shapes, so it's
// nobody's photo, and turned by angles we know. Twenty seconds at two pictures a second, on a loop: ahead, 26 degrees to
// its own left, ahead, 26 degrees to its own right, ahead.
//   node scripts/make-head.mjs e2e/fixtures/made-up-head.y4m.gz          (about 20 seconds)
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const W = 160, H = 120, FRAMES = 40, FPS = 2, AT = [0, -0.02, -3.1];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
/** Distance to a stretched ball at c with radii r, and to a rounded stick from a to b. */
function ball(x, y, z, cx, cy, cz, rx, ry, rz) {
  x -= cx; y -= cy; z -= cz;
  const k = Math.hypot(x / rx, y / ry, z / rz);
  return (k * (k - 1)) / (Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)) + 1e-6);
}
function stick(x, y, z, ax, ay, az, bx, by, bz, r) {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - r;
}
const SKIN = 0, EYE = 1, HAIR = 2, LIPS = 3, SHIRT = 4;
let of = SKIN;                                                          // what the last distance was to
function head(x, y, z) {
  const q = Math.abs(x);                                                // both halves are the same
  let d = ball(x, y, z, 0, 0.12, -0.05, 0.74, 0.92, 0.86);              // skull, jaw, cheeks
  d = smin(d, ball(x, y, z, 0, -0.42, 0.16, 0.52, 0.56, 0.6), 0.18);
  d = smin(d, ball(q, y, z, 0.33, -0.22, 0.52, 0.24, 0.22, 0.24), 0.12);
  d = smax(d, -ball(q, y, z, 0.29, 0.11, 0.9, 0.19, 0.11, 0.16), 0.09); // eye sockets, brow, nose, ears
  d = smin(d, stick(q, y, z, 0.1, 0.25, 0.8, 0.4, 0.27, 0.66, 0.035), 0.08);
  d = smin(d, stick(x, y, z, 0, 0.15, 0.82, 0, -0.14, 1.02, 0.055), 0.06);
  d = smin(d, ball(q, y, z, 0.075, -0.17, 0.93, 0.075, 0.055, 0.08), 0.04);
  d = smin(d, ball(q, y, z, 0.76, 0, -0.05, 0.07, 0.2, 0.13), 0.04);
  of = SKIN;
  const near = (e, what) => { if (e < d) { d = e; of = what; } }, eye = Math.hypot(q - 0.29, y - 0.1, z - 0.66);
  near(eye - 0.145, EYE);
  near(Math.max(eye - 0.16, 0.145 - y), SKIN);                          // upper lids
  near(stick(q, y, z, 0.13, 0.3, 0.83, 0.43, 0.33, 0.66, 0.032), HAIR);
  near(Math.min(ball(x, y, z, 0, -0.385, 0.79, 0.2, 0.042, 0.075), ball(x, y, z, 0, -0.465, 0.775, 0.17, 0.055, 0.08)), LIPS);
  near(Math.max(smax(ball(x, y, z, 0, 0.22, -0.12, 0.82, 0.95, 0.92), -ball(x, y, z, 0, -0.12, 0.95, 0.68, 0.72, 0.75), 0.05), -(y + 0.25 - 0.5 * clamp(-z, 0, 1))), HAIR);
  return d;
}
let sin = 0, cos = 1;
/** The point in the head's own space, where it always looks ahead. */
const own = (x, z) => { x -= AT[0]; z -= AT[2]; return [cos * x - sin * z, sin * x + cos * z]; };
function scene(x, y, z) {
  const dy = y - AT[1], body = Math.min(stick(x, dy, z - AT[2], 0, -1.55, -0.15, 0, -0.75, -0.1, 0.34), ball(x, dy, z - AT[2], 0, -2.35, -0.25, 1.75, 0.85, 0.7));
  const [hx, hz] = own(x, z), far = Math.hypot(hx, dy, hz), d = far > 1.9 ? far - 1.6 : head(hx, dy, hz);
  if (body < d) { of = dy < -1.42 ? SHIRT : SKIN; return body; }
  return d;
}
const unit = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const KEY = unit(-0.5, 0.75, 0.8), FILL = unit(0.8, 0.1, 0.6), COLOUR = [[0.78, 0.56, 0.44], [0.9, 0.9, 0.88], [0.1, 0.07, 0.05], [0.62, 0.26, 0.24], [0.2, 0.28, 0.4]];
function pixel(i, j) {
  const [rx, ry, rz] = unit((i + 0.5 - W / 2) / (H / 2), -(j + 0.5 - H / 2) / (H / 2), -1.55);
  let t = 0, hit = false;
  for (let k = 0; k < 90 && t < 14; k++) { const d = scene(rx * t, ry * t, rz * t); if (d < 0.0012 * t) { hit = true; break; } t += d * 0.85; }
  if (!hit) return [0.5 + 0.1 * ry + 0.06 * rx, 0.52 + 0.1 * ry, 0.53 + 0.12 * ry];                                  // a plain wall
  const x = rx * t, y = ry * t, z = rz * t, e = 0.004, d = scene(x, y, z);
  let c = COLOUR[of];
  if (of === EYE) { const [hx] = own(x, z), r = Math.hypot(Math.abs(hx) - 0.29, y - AT[1] - 0.1); if (r < 0.062) c = r < 0.028 ? [0.02, 0.02, 0.02] : [0.26, 0.16, 0.09]; }
  const n = unit(scene(x + e, y, z) - d, scene(x, y + e, z) - d, scene(x, y, z + e) - d);
  let shadow = 1;
  for (let a = 0.06; a < 1.2; a += 0.11) shadow = Math.min(shadow, clamp((6 * scene(x + KEY[0] * a, y + KEY[1] * a, z + KEY[2] * a)) / a + 0.15, 0, 1));
  const l = 0.85 * Math.max(0, dot(n, KEY)) * shadow + 0.3 * Math.max(0, dot(n, FILL)) + 0.34 * clamp(0.55 + 0.45 * n[1], 0.35, 1);
  return c.map((v) => v * l);
}

const parts = [Buffer.from(`YUV4MPEG2 W${W} H${H} F${FPS}:1 Ip A1:1 C420jpeg\n`)];
for (let f = 0; f < FRAMES; f++) {
  const yaw = ((26 * Math.PI) / 180) * (ease((f - 5) / 5) - ease((f - 15) / 5) - ease((f - 21) / 5) + ease((f - 31) / 5));
  sin = Math.sin(yaw); cos = Math.cos(yaw);
  const Y = Buffer.alloc(W * H), U = new Float64Array((W * H) / 4), V = new Float64Array((W * H) / 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [r, g, b] = pixel(i, j).map((v) => 255 * Math.sqrt(clamp(v, 0, 1))), k = (j >> 1) * (W / 2) + (i >> 1);
    Y[j * W + i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    U[k] += (-0.169 * r - 0.331 * g + 0.5 * b) / 4;
    V[k] += (0.5 * r - 0.419 * g - 0.081 * b) / 4;
  }
  parts.push(Buffer.from("FRAME\n"), Y, Buffer.from(U.map((v) => 128 + v)), Buffer.from(V.map((v) => 128 + v)));
}
writeFileSync(process.argv[2], gzipSync(Buffer.concat(parts), { level: 9 }));

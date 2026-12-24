// The evening room as the headset paints it for itself, once, on the six sides of a cube: a sketch of the rendered one (room.ts),
// with its walls, window, lamps, door and rug where they really are and everything small left out. It's what there is until the
// picture arrives, and all there is if it never does. Left and right are the same: nothing in it may pull anyone to one side.
import { Matrix3 } from "three";
import { TONE, VS } from "@/lib/gl";
import { NOISE } from "../table/shaders";

/** The room, in metres from the eyes: how far to the side walls, the floor, the ceiling, the window's wall and the door's. The
 *  same as in design/blender/room/room.py. */
export const WALLS = { x: 3.5, floor: -1.05, top: 1.87, ahead: 3.7, behind: 3.3 };
/** For each side of the cube (+x, -x, +y, -y, +z, -z): which way its points go across, down, and straight out. */
export const SIDES = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]].map((m) => new Matrix3().fromArray(m));

/** [vertex shader, fragment shader], without the #version line: three.js writes that itself. */
export const EVENING = [VS.replace("#version 300 es\n", ""), `precision highp float;
in vec2 vUv; out vec4 o; uniform mat3 uSide; uniform float uAhead;${NOISE}${TONE}
const vec3 WARM = vec3(1.0, 0.56, 0.24), DUSK = vec3(0.020, 0.018, 0.028);
const float X = ${WALLS.x.toFixed(2)}, EYES = ${(-WALLS.floor).toFixed(2)}, TOP = ${(WALLS.top - WALLS.floor).toFixed(2)}, Z0 = -${WALLS.ahead.toFixed(2)}, Z1 = ${WALLS.behind.toFixed(2)};    // here heights are from the floor
/** 1 inside a box, with an edge as soft as a lens out of focus leaves it. */
float box(vec2 p, vec2 mid, vec2 half_, float e){ vec2 q = smoothstep(half_ + e, half_ - e, abs(p - mid)); return q.x * q.y; }
/** What the two lamps give a point: most of it comes out above and below the shades, a little through the cloth. */
float lamps(vec3 p, vec3 n){
  float s = 0.;
  for (int i = -1; i < 2; i += 2) { vec3 v = vec3(float(i) * 3.28, 1.33, -1.65) - p; float d2 = dot(v, v), d = sqrt(d2); s += max(dot(n, v) / d, 0.) * (0.16 + 0.84 * smoothstep(0.52, 0.74, abs(v.y) / d)) / (d2 + 0.03); }
  return s;
}
vec3 lit(vec3 p, vec3 n){ return DUSK * (0.75 + 0.25 * n.y) * (1. + 1.4 * smoothstep(1.5, -3., p.z)) + WARM * lamps(p, n) * 0.115; }
vec3 plaster(vec3 p, vec2 at){
  vec3 c = mix(vec3(0.115, 0.060, 0.165), vec3(0.78, 0.66, 0.51), smoothstep(0.985, 1.005, p.y)) * (0.90 + 0.20 * fbm(at * 1.7, 4, 0.55));
  return mix(c, vec3(0.025, 0.010, 0.050), box(vec2(p.y, 0.), vec2(1.008, 0.), vec2(0.014, 1.), 0.006));
}
vec3 outside(vec3 d){
  float h = degrees(atan(d.y, length(d.xz))), a = degrees(atan(d.x, -d.z)); h += 0.055 * abs(a);
  vec3 c = mix(vec3(0.75, 0.30, 0.17), vec3(0.48, 0.165, 0.215), smoothstep(1.5, 5., h)); c = mix(c, vec3(0.230, 0.100, 0.280), smoothstep(5., 9.5, h)); c = mix(c, vec3(0.090, 0.055, 0.215), smoothstep(9.5, 15., h)); c = mix(c, vec3(0.032, 0.028, 0.122), smoothstep(15., 23., h));
  h -= 0.055 * abs(a); float far_ = 2.1 + 1.0 * sin(a * 0.21 + 1.2) * sin(a * 0.093), near = 0.7 + 0.8 * sin(a * 0.17 + 4.) * sin(a * 0.31);
  c = mix(c, vec3(0.200, 0.095, 0.185), smoothstep(0.25, -0.25, h - far_)); c = mix(c, vec3(0.078, 0.043, 0.122), smoothstep(0.25, -0.25, h - near));
  float tree = smoothstep(14.5, 17.5, abs(a) + 3.2 * (fbm(vec2(a, h) * 0.55, 4, 0.6) - 0.5) * 2. - 0.10 * max(h, 0.)); return mix(c, vec3(0.012, 0.007, 0.030), max(tree * 0.96, smoothstep(-2.4, -3.2, h))) * 0.30;
}
vec3 ahead(vec3 p, vec3 d){
  float x = abs(p.x), e = 0.014; vec3 light = lit(p, vec3(0., 0., 1.)), c = plaster(p, p.xy) * light, wood = vec3(0.150, 0.070, 0.034);
  float frame = box(p.xy, vec2(0., 1.61), vec2(1.50, 0.79), e), pane = box(p.xy, vec2(0., 1.61), vec2(1.43, 0.72), e);
  pane *= smoothstep(0.045 - e, 0.045 + e, abs(x - 0.50)) * smoothstep(0.035 - e, 0.035 + e, abs(p.y - 1.975));
  c = mix(mix(c, wood * light * 0.8, frame), outside(d), pane);
  c = mix(c, wood * light, box(p.xy, vec2(0., 0.20), vec2(1.45, 0.20), 0.02)); c = mix(c, vec3(0.150, 0.080, 0.300) * light * 1.5, box(p.xy, vec2(0., 0.44), vec2(1.45, 0.045), 0.02));
  float fold = 0.5 + 0.5 * sin(x * 82. + 1.1 * sin(p.y * 1.7 + x * 9.)); return mix(c, vec3(0.42, 0.30, 0.41) * light * (0.35 + 0.65 * fold), box(vec2(x, p.y), vec2(1.78, 1.29), vec2(0.30, 1.29), 0.02));
}
vec3 beside(vec3 p, vec3 n){
  vec2 q = vec2(p.z + 1.65, p.y); vec3 light = lit(p, n), c = plaster(p, p.zy) * light;
  for (int i = -1; i < 2; i += 2) { vec2 m = vec2(float(i) * 0.53, 1.84); c = mix(mix(c, vec3(0.10, 0.05, 0.026) * light, box(q, m, vec2(0.23, 0.30), 0.012)), vec3(0.60, 0.50, 0.36) * light * 0.8, box(q, m, vec2(0.20, 0.27), 0.012)); }
  c = mix(c, vec3(0.105, 0.052, 0.028) * (light + 0.012), box(q, vec2(0.05, 0.41), vec2(1.10, 0.41), 0.02));
  float shade = smoothstep(0.014, -0.014, abs(q.x) - 0.188 + (q.y - 1.33) * 0.18) * smoothstep(0.139, 0.111, abs(q.y - 1.33)); return mix(c, vec3(1.0, 0.60, 0.27) * (0.40 + 0.95 * exp(-(q.y - 1.33) * (q.y - 1.33) * 60.)), shade);
}
vec3 behind(vec3 p){
  float x = abs(p.x); vec3 light = lit(p, vec3(0., 0., -1.)) + WARM * 0.030 * smoothstep(3.6, 0.2, x), c = plaster(p, p.xy) * light;
  vec2 cell = vec2(floor((x - 0.92) * 9.), floor(p.y / 0.39)); float thing = box(vec2(fract((x - 0.92) * 9.), fract(p.y / 0.39)), vec2(0.5, 0.33), vec2(0.40, 0.30), 0.10);
  c = mix(c, mix(vec3(0.045, 0.024, 0.018), mix(vec3(0.20, 0.13, 0.26), vec3(0.42, 0.26, 0.17), hash(cell + 3.)), thing * 0.8) * light, box(vec2(x, p.y), vec2(2.05, 1.03), vec2(1.13, 1.03), 0.02));
  c = mix(c, vec3(0.14, 0.066, 0.032) * light, box(p.xy, vec2(0., 1.12), vec2(0.61, 1.12), 0.012));
  vec3 hall = mix(vec3(0.060, 0.026, 0.036), vec3(0.40, 0.235, 0.105), smoothstep(0.86, 0.92, p.y)) * (0.5 + 0.8 * exp(-dot(p.xy - vec2(0., 1.15), p.xy - vec2(0., 1.15)) * 3.)); return mix(c, hall, box(p.xy, vec2(0., 1.07), vec2(0.52, 1.07), 0.012));
}
vec3 above(vec3 p){
  float b = abs(fract(p.x + 0.5) - 0.5); vec3 light = lit(p, vec3(0., -1., 0.)), c = vec3(0.60, 0.49, 0.36) * light * (0.9 + 0.2 * fbm(vec2(p.x, p.z * 5.), 3, 0.5));
  return mix(c * smoothstep(0.03, 0.22, b), vec3(0.095, 0.044, 0.022) * light * 1.2, smoothstep(0.085, 0.065, b));
}
vec3 below(vec3 p){
  vec3 light = lit(p, vec3(0., 1., 0.)), c = vec3(0.250, 0.150, 0.095) * (0.80 + 0.4 * fbm(p.xz * 1.3, 4, 0.6)) * light; vec2 q = p.xz - vec2(0., -0.565); float a = atan(q.y, q.x) / 0.7853982, r = length(q), petal = 1.68 - 0.19 * (1. - pow(abs(sin(a * 3.14159265 * 0.5 + 1.5707963)), 0.62));
  float seam = abs(fract(a) - 0.5) * 0.7853982 * r; vec3 wool = vec3(0.120, 0.068, 0.200) * (0.85 + 0.3 * fbm(p.xz * 9., 3, 0.6)) * mix(0.35, 1., smoothstep(0.005, 0.035, max(seam, 0.75 - r)));
  c = mix(c, wool * (light + DUSK * 0.6), smoothstep(0.015, -0.015, r - petal)); return c * (1. - 0.72 * box(p.xz, vec2(0., -0.645), vec2(0.62, 0.32), 0.24)) * (1. - 0.4 * exp(-dot(p.xz, p.xz) * 7.));
}
void main(){
  vec2 q = vUv * 2. - 1.; vec3 d = uSide * vec3(q, 1.); if (d.z < 0.) d.z /= uAhead; d = normalize(d); vec3 eye = vec3(0., EYES, 0.);
  vec3 to = vec3((sign(d.x) * X) / d.x, ((d.y > 0. ? TOP : 0.) - EYES) / d.y, (d.z > 0. ? Z1 : Z0) / d.z); float t = min(to.x, min(to.y, to.z)); vec3 p = eye + d * t, c;
  if (t == to.z) c = d.z < 0. ? ahead(p, d) : behind(p); else if (t == to.x) c = beside(p, vec3(-sign(d.x), 0., 0.)); else c = d.y > 0. ? above(p) : below(p);
  vec3 near = vec3(X - abs(p.x), min(p.y, TOP - p.y), min(p.z - Z0, Z1 - p.z)) + vec3(t == to.x, t == to.y, t == to.z) * 9.;    // corners gather the dark
  c *= (1. - 0.40 * exp(-near.x * 3.2)) * (1. - 0.40 * exp(-near.y * 3.2)) * (1. - 0.35 * exp(-near.z * 3.2));
  o = vec4(toScreen(c) + (hash(vUv * 917.) + hash(vUv * 613. + 0.3) - 1.) / 255., 1.);
}`];

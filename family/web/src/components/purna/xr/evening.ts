// The evening room as the headset paints it for itself: a plain room at dusk, a little out of focus. It's painted once, all
// round, and then only looked at. Left and right are the same on purpose: nothing in it may pull anyone to one side.
import { TONE, VS } from "@/lib/gl";
import { NOISE } from "../table/shaders";

/** [vertex shader, fragment shader], without the #version line: three.js writes that itself. */
export const EVENING = [VS.replace("#version 300 es\n", ""), `precision highp float;
in vec2 vUv; out vec4 o;${NOISE}${TONE}
const vec3 WARM = vec3(1.0, 0.52, 0.20);
const float BACK = -3.0, SIDE = 2.9, TOP = 2.55, EYES = 1.05;                                 // metres; the eyes are over the middle of the floor
/** 1 inside a box, with an edge as soft as a lens out of focus leaves it. */
float box(vec2 p, vec2 mid, vec2 half_, float e){ vec2 q = smoothstep(half_ + e, half_ - e, abs(p - mid)); return q.x * q.y; }
vec3 sky(vec3 d){
  float h = d.y / length(d.xz), a = atan(d.x, -d.z);
  vec3 c = mix(vec3(0.46, 0.180, 0.110), vec3(0.125, 0.070, 0.150), smoothstep(-0.02, 0.11, h)); c = mix(c, vec3(0.016, 0.021, 0.075), smoothstep(0.05, 0.40, h));
  float hill = 0.012 + 0.020 * sin(a * 5.1 + 1.0) * sin(a * 2.3) + 0.012 * sin(a * 13.);
  c = mix(c, vec3(0.030, 0.018, 0.050), smoothstep(hill + 0.016, hill - 0.016, h));
  for (int i = 0; i < 26; i++) {                                                              // windows a long way off
    float s = float(i), x = (hash(vec2(s, 3.7)) - 0.5) * 1.15, y = -0.115 + 0.105 * hash(vec2(s, 9.1)), r = 0.010 + 0.009 * hash(vec2(s, 5.3));
    c += mix(WARM, vec3(1.0, 0.78, 0.52), hash(vec2(s, 1.3))) * smoothstep(r + 0.004, r - 0.004, length(vec2(a - x, h - y))) * (0.10 + 0.22 * hash(vec2(s, 7.7)));
  }
  return c;
}
/** What one lamp on the wall gives a point, by how far it is and how the wall faces it. */
float lamp(vec3 p, vec3 n, float side){
  vec3 v = vec3(side * 2.28, 1.62, BACK + 0.16) - p; float d2 = dot(v, v), cone = 0.55 + 0.45 * abs(v.y) / sqrt(d2 + 1e-4);
  return max(dot(n, v) / sqrt(d2 + 1e-4), 0.) * cone * 0.15 / (d2 + 0.07);
}
vec3 wall(vec3 p, vec3 n, vec2 at, vec3 base){
  vec3 c = base * (0.88 + 0.24 * fbm(at * 1.7, 4, 0.55));
  return c * (vec3(0.050, 0.044, 0.085) + WARM * (lamp(p, n, -1.) + lamp(p, n, 1.)));
}
/** The far wall: a window as wide as an arm span and a half, its curtains, and a lamp either side. */
vec3 far(vec3 p, vec3 d){
  vec3 c = wall(p, vec3(0., 0., 1.), p.xy, vec3(0.34, 0.245, 0.33)); float x = abs(p.x), e = 0.016;
  float frame = box(p.xy, vec2(0., 1.32), vec2(1.30, 0.80), e), glass = box(p.xy, vec2(0., 1.32), vec2(1.22, 0.72), e);
  glass *= smoothstep(0.018 - e, 0.018 + e, abs(x - 0.41)) * smoothstep(0.016 - e, 0.016 + e, abs(p.y - 1.62));
  c = mix(c, vec3(0.030, 0.016, 0.018), frame);
  c = mix(c, sky(d), glass);
  float fold = 0.5 + 0.5 * sin(x * 62. + 0.7 * sin(p.y * 2.1 + x * 3.)), hang = box(vec2(x, p.y), vec2(1.40, 1.16), vec2(0.27, 1.14), 0.022), inner = smoothstep(1.62, 1.14, x);
  vec3 linen = vec3(0.50, 0.40, 0.42) * (0.42 + 0.58 * fold) * (vec3(0.055, 0.046, 0.090) + vec3(0.20, 0.105, 0.125) * inner * 0.8 + WARM * lamp(p, vec3(0., 0., 1.), sign(p.x)) * 0.8);
  c = mix(c, linen, hang);
  c = mix(c, vec3(0.040, 0.020, 0.018), box(vec2(x, p.y), vec2(0.86, 2.315), vec2(0.90, 0.020), 0.012));        // the rail
  vec2 q = vec2(x - 2.28, p.y - 1.62); float shade = smoothstep(0.018, -0.018, abs(q.x) - 0.075 + q.y * 0.10) * smoothstep(0.105 + e, 0.105 - e, abs(q.y));
  c += WARM * exp(-dot(q, q) * 24.) * 0.13;
  return mix(c, vec3(1.0, 0.60, 0.29) * (0.42 + 0.45 * exp(-q.y * q.y * 170.)), shade);
}
void main(){
  float s = vUv.x * 6.2831853, th = (1. - vUv.y) * 3.14159265; vec3 d = vec3(-cos(s) * sin(th), cos(th), -sin(s) * sin(th)), eye = vec3(0., EYES, 0.);
  vec3 to = vec3((sign(d.x) * SIDE) / d.x, ((d.y > 0. ? TOP : 0.) - EYES) / d.y, (d.z > 0. ? 2.6 : BACK) / d.z); float t = min(to.x, min(to.y, to.z)); vec3 p = eye + d * t, c;
  if (t == to.z) c = d.z < 0. ? far(p, d) : wall(p, vec3(0., 0., -1.), p.xy, vec3(0.32, 0.23, 0.31));
  else if (t == to.x) {
    c = wall(p, vec3(-sign(d.x), 0., 0.), p.zy, vec3(0.32, 0.23, 0.31));
    float frame = box(p.zy, vec2(-1.15, 1.50), vec2(0.36, 0.46), 0.014), paper = box(p.zy, vec2(-1.15, 1.50), vec2(0.32, 0.42), 0.014);
    vec3 light = vec3(0.050, 0.044, 0.085) + WARM * lamp(p, vec3(-sign(d.x), 0., 0.), sign(d.x)) * 1.2;
    c = mix(mix(c, vec3(0.06, 0.030, 0.022) * light * 3., frame), vec3(0.62, 0.54, 0.50) * light * (1. - 0.55 * smoothstep(0.20, 0.17, length((p.zy - vec2(-1.15, 1.50)) * vec2(1.0, 0.86)))), paper);
  } else if (d.y > 0.) c = wall(p, vec3(0., -1., 0.), p.xz, vec3(0.26, 0.20, 0.27));
  else {
    float plank = fract(p.x * 6.2), n = hash(vec2(floor(p.x * 6.2), floor(p.z * 0.8 + hash(vec2(floor(p.x * 6.2), 2.)) * 7.)));
    vec3 wood = vec3(0.175, 0.088, 0.048) * (0.65 + 0.6 * n) * (0.75 + 0.5 * fbm(vec2(p.x * 26., p.z * 1.6), 3, 0.6)) * (0.55 + 0.45 * smoothstep(0., 0.05, plank) * smoothstep(1., 0.95, plank));
    c = wood * (vec3(0.055, 0.048, 0.095) + WARM * (lamp(p, vec3(0., 1., 0.), -1.) + lamp(p, vec3(0., 1., 0.), 1.)));
    vec3 r = vec3(d.x, -d.y, d.z); float up_ = (BACK - p.z) / r.z; vec3 h = p + r * up_;                          // the window again, in the polish
    if (r.z < 0.) c += sky(r) * box(h.xy, vec2(0., 1.32), vec2(1.22, 0.72), 0.22) * (0.06 + 0.5 * pow(1. - clamp(-d.y, 0., 1.), 4.));
    float rug = length((p.xz - vec2(0., -0.75)) / vec2(1.75, 1.20)), on = smoothstep(1.02, 0.98, rug), band = smoothstep(0.03, 0.015, abs(rug - 0.88));
    c = mix(c, (vec3(0.115, 0.045, 0.165) + vec3(0.26, 0.15, 0.05) * band) * (0.85 + 0.3 * fbm(p.xz * 40., 2, 0.5)) * (vec3(0.060, 0.050, 0.095) + WARM * (lamp(p, vec3(0., 1., 0.), -1.) + lamp(p, vec3(0., 1., 0.), 1.))), on);
  }
  vec3 near = vec3(SIDE - abs(p.x), min(p.y, TOP - p.y), min(p.z - BACK, 2.6 - p.z)); near += vec3(t == to.x, t == to.y, t == to.z) * 9.;  // corners gather the dark
  c *= 1. - 0.42 * exp(-near.x * 3.2) - 0.42 * exp(-near.y * 3.2) * (1. - 0.42 * exp(-near.x * 3.2));
  c *= 1. - 0.35 * exp(-near.z * 3.2);
  o = vec4(toScreen(c * 0.62) + (hash(vUv * 917.) + hash(vUv * 613. + 0.3) - 1.) / 255., 1.);
}`];

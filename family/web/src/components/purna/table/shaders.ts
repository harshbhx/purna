// The table you play on, in GLSL. Same light, flames, glow and tone curve as the pictures on the site (lib/gl.ts), but
// worked out live: any layout, any lamp lit, from any angle. Lengths are centimetres; light is linear.
import { FLAME } from "@/lib/gl";

export const MAX_LIT = 24, MAX_ITEMS = 48;
/** The part of the table the light map covers (cm): x from, z from, width, depth. */
export const MAP = [-56, -40, 112, 80];
/** The wall stands this far behind the middle of the table. */
export const WALL_Z = -37;
export const HEAD = `#version 300 es
precision highp float; precision highp int;
const vec3 GOLD = vec3(1.0, 0.56, 0.22), MOON = vec3(0.5, 0.66, 1.0), DAY = vec3(1.0, 0.93, 0.86), SUN = vec3(1.0, 0.83, 0.62);
const vec3 SUNWARD = vec3(-0.70, 0.62, -0.35);          // in the morning the light comes in from the left, and from behind the table
const vec4 MAP = vec4(${MAP.map((x) => x.toFixed(1)).join(", ")}); const float WALL_Z = ${WALL_Z.toFixed(1)};
const float FLAME_Y = 0.52;                       // the middle of the flame, for a lamp 1 cm across
// How much more a surface mirrors when seen from the side (Schlick). Two unit vectors can meet at a hair over 1, and pow()
// of a negative number is undefined: one such pixel, and the glow spreads it into a black patch.
float grazing(float facing){ return pow(clamp(1. - facing, 0., 1.), 5.); }
// Morning sun through a window, lying across the table: 0 in the shade, 1 in the sun.
float sunOn(vec2 p){
  vec2 q = vec2(p.x + p.y * 0.62, p.y) / vec2(23., 15.) + vec2(1.32, 0.62), f = abs(fract(q) - 0.5), n = floor(q);
  float in_ = step(0., n.x) * step(n.x, 2.) * step(0., n.y) * step(n.y, 1.);
  return in_ * smoothstep(0.5, 0.455, f.x) * smoothstep(0.5, 0.44, f.y);
}
`;
export const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p, int n, float rough){ float a = 1., s = 0., w = 0.; for (int i = 0; i < 9; i++) { if (i >= n) break; s += a * noise(p); w += a; a *= rough; p = p * 2.03 + 17.17; } return s / w; }
`;

/** Oiled hardwood in long boards, drawn once into a texture: colour in rgb (square root), grain in alpha. */
export const WOOD = HEAD + NOISE + `
in vec2 vUv; out vec4 o; uniform vec4 uArea;
void main(){
  vec2 p = uArea.xy + vUv * uArea.zw;
  float b = p.y / 17.2 + 0.37, id = floor(b), r = hash(vec2(id * 7.3 + 1.7, 3.1));
  vec2 q = vec2(p.x * 0.022 + r * 9., p.y * 1.15 + r * 31.);
  q.y += 1.5 * (fbm(vec2(p.x * 0.017 + r * 5., p.y * 0.10), 3, 0.5) - 0.5) * 3.;
  float g = fbm(q, 8, 0.70);
  g = clamp((g - 0.5) * 1.35 + 0.5, 0., 1.);
  float pores = fbm(vec2(p.x * 0.32, p.y * 9.0), 3, 0.7);
  vec3 c = mix(vec3(0.040, 0.0175, 0.0075), vec3(0.092, 0.044, 0.019), smoothstep(0.18, 0.46, g));
  c = mix(c, vec3(0.155, 0.078, 0.034), smoothstep(0.46, 0.66, g));
  c = mix(c, vec3(0.225, 0.122, 0.055), smoothstep(0.66, 0.90, g));
  c *= mix(0.62, 1.0, smoothstep(0.30, 0.66, pores)) * mix(0.86, 1.12, r);
  float gap = smoothstep(0.5 - 0.016, 0.5 - 0.005, abs(fract(b) - 0.5));
  c = mix(c, vec3(0.006, 0.003, 0.0015), gap);
  o = vec4(sqrt(c * 3.), g * (1. - gap));
}`;

/** How the light falls on the table from above, a point at a time. `/play` adds up every lamp whenever something changes; a
 *  headset keeps the sum and adds only the lamp that's changing (xr/shaders.ts). */
export const FALLS = `
uniform int uN; uniform vec4 uLamp[${MAX_LIT}]; uniform int uM; uniform vec4 uItem[${MAX_ITEMS}];
/** How open a point is to the rest of the room: the dark under each thing's foot. */
float openness(vec2 p){
  float open = 1.;
  for (int j = 0; j < ${MAX_ITEMS}; j++) { if (j >= uM) break;
    float d = max(length(p - uItem[j].xy) / uItem[j].z - 0.15, 0.) / 0.25;
    open *= 1. - uItem[j].w * 0.86 * exp(-d * d); }
  return open;
}
/** What one lamp (x, z, strength, size) gives a point. */
float lamplight(vec4 L, vec2 p){
  vec2 v = p - L.xy; float h = FLAME_Y * L.w, vv = dot(v, v), d2 = vv + h * h;
  float a = L.z * h / (d2 * sqrt(d2)) * smoothstep(0.55, 1.65, sqrt(vv) / L.w);            // the lamp's own bowl shades its foot
  for (int j = 0; j < ${MAX_ITEMS}; j++) { if (j >= uM) break;                              // the other bowls throw long soft shadows
    vec2 b = uItem[j].xy - L.xy; float t = dot(b, v) / max(vv, 1e-3);
    if (dot(b, b) < 0.5 || t <= 0. || t >= 1.) continue;
    float s = uItem[j].z, q = length(b - v * t) / s, hh = h * (1. - t) / s;
    a *= 1. - uItem[j].w * smoothstep(0.58, 0.34, q) * smoothstep(0.40, 0.22, hh); }
  return a;
}`;
/** The table from above: how much lamplight reaches each point (r), and how open it is to the rest of the room (g). */
export const LIGHT_MAP = HEAD + FALLS + `
in vec2 vUv; out vec4 o;
void main(){
  vec2 p = MAP.xy + vUv * MAP.zw; float e = 0.;
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break; e += lamplight(uLamp[i], p); }
  o = vec4(e, openness(p), 0., 1.);
}`;

const SEE = `
uniform mat4 uInv; uniform vec3 uEye;
/** The point of the room behind a pixel. w: 0 table, 1 wall. */
vec4 behind(vec2 uv){
  vec4 f = uInv * vec4(uv * 2. - 1., 1., 1.); vec3 r = normalize(f.xyz / f.w - uEye);
  float t = r.y < -1e-4 ? -uEye.y / r.y : 1e6, w = r.z < -1e-4 ? (WALL_Z - uEye.z) / r.z : 1e6;
  return t < w ? vec4(uEye + r * t, 0.) : vec4(uEye + r * w, 1.);
}`;

/** What the flames do to a surface: their light on a wall that faces `n`, and each one's streak on the polished wood. */
export const FLAMELIGHT = `
uniform int uN; uniform vec4 uLamp[${MAX_LIT}];
float onWall(vec3 p, vec3 n){
  float s = 0.;
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break;
    vec3 d = vec3(uLamp[i].x, FLAME_Y * uLamp[i].w, uLamp[i].y) - p; float dd = dot(d, d); s += uLamp[i].z * max(dot(d, n), 0.) / (dd * sqrt(dd)); }
  return s;
}
/** The way to a flame from p on the wood, and how much of it gets there past its own bowl. */
vec4 flameFrom(vec4 lamp, vec3 p){
  vec3 d = vec3(lamp.x, FLAME_Y * 1.12 * lamp.w, lamp.y) - p; float dd = dot(d, d), hide = smoothstep(0.55, 0.95, length(p.xz - lamp.xy) / lamp.w);
  return vec4(d / sqrt(dd), lamp.z / dd * hide * 5.0);
}
/** How much of a flame at L the oiled wood mirrors toward V. */
float mirrored(vec3 V, vec3 L){
  const float ax = 0.115, az = 0.30; vec3 H = normalize(V + L);                             // the grain runs across, so highlights stretch toward you
  float k = (H.x * H.x) / (ax * ax) + (H.z * H.z) / (az * az) + H.y * H.y, D = 1. / (3.14159 * ax * az * k * k);
  float F = 0.045 + 0.955 * grazing(dot(V, H)), nl = max(L.y, 0.), nv = max(V.y, 0.05);
  return D * F * nl * 0.25 / mix(nl * nv, 1., 0.12);
}
float onWood(vec3 p, vec3 eye){
  float s = 0.; vec3 V = normalize(eye - p);
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break; vec4 f = flameFrom(uLamp[i], p); s += f.w * mirrored(V, f.xyz); }
  return s;
}`;

/** Drawn at half size, because it's soft: the flames on the wood and on the wall. */
export const SHEEN = HEAD + SEE + FLAMELIGHT + `
in vec2 vUv; out vec4 o;
void main(){ vec4 at = behind(vUv); o = vec4(at.w > 0.5 ? onWall(at.xyz, vec3(0., 0., 1.)) : onWood(at.xyz, uEye), 0., 0., 1.); }`;

/** The two surfaces of the room, lit: a lime-washed wall and the oiled wood of the table. Their `shine` comes from FLAMELIGHT. */
export const SURFACES = `
uniform sampler2D uMap, uWood; uniform vec4 uArea; uniform float uMoon, uDay, uGlow; uniform vec3 uBeam;
float panes(vec2 p){                                                                        // moonlight through a window, two panes by three
  vec2 q = p / vec2(9.5, 10.5), f = abs(fract(q) - 0.5); vec2 e = smoothstep(vec2(0.0), vec2(0.55), q) * smoothstep(vec2(2., 3.), vec2(1.45, 2.45), q);
  return e.x * e.y * smoothstep(0.5, 0.36, f.x) * smoothstep(0.5, 0.38, f.y);
}
float beamAt(float x){ return uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., x * uBeam.z); }   // the hint: light from one end of the table
// at: where on the plaster; window: the same point from the corner of the moonlit window; y: how far above the table.
vec3 limeWall(vec2 at, vec2 window, float y, float shine, float beam){
  float n = fbm(at * vec2(0.05, 0.06) + 3., 5, 0.6);
  vec3 lime = mix(vec3(0.150, 0.128, 0.112), vec3(0.262, 0.230, 0.200), n);
  float fromWindow = 1.25 - 0.55 * smoothstep(-60., 60., at.x);
  return lime * (GOLD * (shine + uGlow * 0.05) + MOON * uMoon * (0.10 + 0.9 * panes(window)) + GOLD * beam * 1.1 * exp(-y / 34.) + DAY * vec3(1.0, 0.97, 0.92) * uDay * 4.6 * fromWindow);
}
vec3 oiledWood(vec3 p, vec3 eye, float shine, float beam){
  vec4 w = texture(uWood, (p.xz - uArea.xy) / uArea.zw); vec3 alb = w.rgb * w.rgb / 3.;
  float fine = noise(vec2(p.x * 0.7, p.z * 17.)); alb *= 0.86 + 0.28 * fine;
  vec2 m = texture(uMap, (p.xz - MAP.xy) / MAP.zw).rg; float open = m.g;
  if (uDay > 0.) alb = mix(vec3(0.255, 0.150, 0.080), vec3(0.560, 0.385, 0.235), smoothstep(0.12, 0.80, w.a)) * mix(0.55, 1., smoothstep(0.004, 0.02, w.a)) * (0.90 + 0.20 * fine);   // by day the same boards look like pale oak
  vec3 c = alb * (GOLD * (m.r * 1.5 + uGlow * 0.10 * open) + MOON * uMoon * open * 0.8 + GOLD * beam * open * 1.6 + DAY * uDay * open * 1.45);
  if (uDay > 0.) {                                                                          // whatever stands in the sun throws its shadow to the right
    float shade = min(texture(uMap, (p.xz + vec2(-1.7, -0.85) - MAP.xy) / MAP.zw).g, texture(uMap, (p.xz + vec2(-3.1, -1.55) - MAP.xy) / MAP.zw).g);
    c += alb * SUN * uDay * 2.9 * sunOn(p.xz) * smoothstep(0.18, 0.92, shade);
  }
  c += GOLD * shine * (0.55 + 0.75 * w.a) * (0.82 + 0.36 * fine);
  vec3 V = normalize(eye - p); float F = 0.03 + 0.9 * grazing(V.y);
  return c + F * open * (GOLD * uGlow * 0.05 + GOLD * beam * 0.6 * (0.4 + w.a) + MOON * uMoon * 0.05 + DAY * uDay * 0.22);
}`;

/** Wood, wall, the light on them, and the ring round a picked lamp. */
export const ROOM = HEAD + NOISE + SEE + SURFACES + `
in vec2 vUv; out vec4 o; uniform sampler2D uSheen; uniform vec4 uRing; uniform float uTurn;
void main(){
  vec4 at = behind(vUv); vec3 p = at.xyz, c; float shine = texture(uSheen, vUv).r, beam = beamAt(p.x);
  if (at.w > 0.5) {
    c = limeWall(p.xy, vec2(p.x + 33. + p.y * 0.18, p.y - 9.), p.y, shine, beam);
    c *= mix(uDay > 0. ? 0.55 : 0.04, 1., smoothstep(0.0, 2.2, p.y));
  } else {
    c = oiledWood(p, uEye, shine, beam);
    c *= mix(uDay > 0. ? 0.42 : 0.03, 1., smoothstep(WALL_Z + 0.2, WALL_Z + 1.9, p.z));                          // the gap behind the table
    if (uRing.z > 0.) {
      vec2 d = p.xz - uRing.xy; float r = length(d), px = fwidth(r) + 0.02;
      float ring = smoothstep(0.17 + px, 0.17 - px * 0.2, abs(r - uRing.z));
      float a = atan(d.x, -d.y) / 6.28318; a = a < 0. ? a + 1. : a;
      ring *= uTurn < 0. ? 1. : mix(0.22, 1., step(a, uTurn));
      c = mix(c, vec3(1.25, 1.12, 0.86), ring * uRing.w);
    }
  }
  o = vec4(c, 1.);
}`;

export const MESH_VS = HEAD + `
in vec3 aPos; in vec3 aNor; in vec2 aMat; in vec4 iPlace; in vec4 iState;
// "centroid": on the edge of a thin sliver, a smoothed pixel must not guess past the end of it.
uniform mat4 uVP; centroid out vec3 vP; centroid out vec3 vN; centroid out vec3 vL; flat out vec2 vMat; centroid out float vChip; flat out vec4 vPlace; flat out vec4 vState;
void main(){
  float s = iPlace.z, a = iState.z, ca = cos(a), sa = sin(a);
  vec3 p = aPos, n = aNor; vL = p;
  if (aMat.x > 4.5 && aMat.x < 5.5) p *= iState.x > 0.02 ? vec3(1., mix(0.35, 1., min(iState.x, 1.)), 1.) : vec3(0.);     // tea rises as the cup fills
  p = vec3(ca * p.x - sa * p.y, sa * p.x + ca * p.y, p.z); n = vec3(ca * n.x - sa * n.y, sa * n.x + ca * n.y, n.z);   // a small rock when a broken one is tapped
  p.y += abs(sa) * 0.2;
  vP = vec3(iPlace.x, 0., iPlace.y) + p * s; vN = n; vMat = aMat; vChip = aMat.y; vPlace = iPlace; vState = iState;
  gl_Position = uVP * vec4(vP, 1.);
}`;

export const MESH = HEAD + NOISE + `
// The way out from the middle of the thing. A headset can turn one on the spot, and says its own (xr/shaders.ts).
#ifndef OUTWARD
#define OUTWARD normalize(vec3(vL.x, 0.0001, vL.z))
#endif
centroid in vec3 vP; centroid in vec3 vN; centroid in vec3 vL; flat in vec2 vMat; centroid in float vChip; flat in vec4 vPlace; flat in vec4 vState; out vec4 o;
uniform int uN; uniform vec4 uLamp[${MAX_LIT}]; uniform sampler2D uMap; uniform vec3 uEye, uBeam; uniform float uMoon, uDay, uGlow, uCut, uClear;
void main(){
  if (uCut != 0. && (vP.x - vPlace.x) * uCut < -0.06 * vPlace.z) discard;                   // "feel neglect", strong: half of every object is gone
  int m = int(vMat.x + 0.5); float lit = vState.x, s = vPlace.z; vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0. && m != 0) N = -N;
  float n = fbm(vL.xz * 7. + vL.y * vec2(9., -6.) + vPlace.xy, 5, 0.62);
  vec3 alb; float shine = 0.; 
  if (m == 0) { alb = mix(vec3(0.30, 0.108, 0.050), vec3(0.47, 0.200, 0.098), smoothstep(0.3, 0.72, n)); alb = mix(alb, vec3(0.56, 0.30, 0.18) * (0.82 + 0.36 * n), vChip); alb *= 0.97 + 0.03 * sin(vL.y * 210. + n * 5.); }
  else if (m == 1) { alb = vec3(0.045, 0.018, 0.004); shine = 1.; }
  else if (m == 2) alb = vec3(0.5, 0.46, 0.38);
  else if (m == 3) { alb = mix(vec3(0.30, 0.022, 0.012), vec3(0.50, 0.16, 0.03), smoothstep(0.55, 0.85, fbm(vec2(atan(vL.x, vL.z) * 9., vL.y * 5.), 3, 0.6)) * 0.55); alb = mix(alb, vec3(0.80, 0.66, 0.38), vChip); alb = mix(alb, vec3(0.88, 0.300, 0.012), lit * 0.86); shine = 0.35 * (1. - vChip); }
  else if (m == 4) {                                                                        // a lilac glaze outside, cream inside, bare clay where it broke
    float out_ = smoothstep(-0.05, 0.10, dot(normalize(vN), OUTWARD)) * smoothstep(0.625, 0.60, vL.y);
    alb = mix(vec3(0.74, 0.69, 0.62), mix(vec3(0.275, 0.185, 0.46), vec3(0.36, 0.26, 0.56), n), out_); alb = mix(alb, vec3(0.50, 0.40, 0.31), vChip); shine = 0.45 * (1. - vChip);
  }
  else if (m == 5) { alb = mix(vec3(0.42, 0.38, 0.32), vec3(0.20, 0.055, 0.012), lit); shine = lit; }
  else if (m == 6) alb = vec3(0.10, 0.05, 0.02);
  else if (m == 7) {                                                                        // a petal: creamy, warmer at the heart; marigold once it's found
    alb = mix(vec3(0.80, 0.77, 0.74), vec3(0.90, 0.88, 0.86), vChip) * (0.93 + 0.07 * sin(atan(vL.z, vL.x) * 60.));
    alb = mix(alb, mix(vec3(0.60, 0.120, 0.001), vec3(0.90, 0.285, 0.003), vChip), lit);
  }
  else if (m == 8) { alb = mix(vec3(0.62, 0.30, 0.010), vec3(0.86, 0.50, 0.03), smoothstep(0.35, 0.65, noise(vL.xz * 130.))); alb = mix(alb, vec3(0.040, 0.010, 0.068), lit); }
  else if (m == 9) alb = mix(vec3(0.075, 0.16, 0.035), vec3(0.13, 0.25, 0.06), n);
  else {                                                                                    // baked: pale on top, browner at the edge, crumbs where it's bitten
    float rr = length(vL.xz), an = atan(vL.z, vL.x), top = smoothstep(0.60, 0.80, normalize(vN).y);
    alb = mix(vec3(0.42, 0.205, 0.070), vec3(0.72, 0.455, 0.205), smoothstep(0.46, 0.26, rr) * 0.6 + 0.4 * n) * (0.90 + 0.18 * noise(vL.xz * 46.));
    vec2 h = vec2(cos(an * 8.), 0.); float dot_ = smoothstep(0.030, 0.018, length(vec2(rr - 0.30, (abs(fract(an / 6.28318 * 9.) - 0.5) - 0.5) * 6.28318 / 9. * 0.30))) + smoothstep(0.030, 0.018, length(vec2(rr - 0.145, (abs(fract(an / 6.28318 * 4.) - 0.5) - 0.5) * 6.28318 / 4. * 0.145)));
    alb = mix(alb, vec3(0.20, 0.085, 0.028), clamp(dot_, 0., 1.) * top * 0.85);
    alb = mix(alb, vec3(0.80, 0.57, 0.31) * (0.72 + 0.5 * noise(vL.xz * 80. + vL.y * 60.)), vChip * 0.9);
    float edge = (0.385 + 0.014 * sin(an * 5. + 1.) + 0.010 * sin(an * 9. + vPlace.x)) * smoothstep(0., 0.9, lit), iced = smoothstep(edge + 0.008, edge - 0.008, rr) * top;
    alb = mix(alb, mix(vec3(0.90, 0.235, 0.006), vec3(0.93, 0.300, 0.016), n), iced); shine = max(shine, 0.55 * iced);
    N = normalize(N + iced * smoothstep(edge - 0.045, edge, rr) * vec3(vL.x, 0., vL.z) / max(rr, 1e-3) * 0.7);
    vec2 cell = floor(vL.xz * 13.), off = vL.xz * 13. - cell - 0.5; float k = hash(cell + vPlace.xy), turn = k * 40.;
    off += 0.28 * vec2(sin(k * 91.), cos(k * 57.)); off = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * off;
    float bit = smoothstep(0.075, 0.05, abs(off.y)) * smoothstep(0.24, 0.20, abs(off.x)) * step(0.42, k) * smoothstep(edge - 0.02, edge - 0.05, rr) * iced;
    alb = mix(alb, k > 0.72 ? vec3(0.92, 0.90, 0.88) : vec3(0.105, 0.028, 0.25), bit);       // sprinkles
  }
  bool lamp = m <= 2;
  // Light from the other lamps, which the near wall of a bowl hides from its inside.
  float inside = lamp ? smoothstep(0.02, -0.25, dot(N, OUTWARD)) : 0., deep = mix(1., smoothstep(0.02, ${(2.4 / 7.88).toFixed(3)}, vL.y), inside);
  float e = 0., hi = 0.;
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break;
    vec3 d = vec3(uLamp[i].x, FLAME_Y * uLamp[i].w, uLamp[i].y) - vP; float dd = dot(d, d); vec2 g = uLamp[i].xy - vPlace.xy;
    vec3 L = d / sqrt(dd); float nl = max(dot(N, L), 0.);
    if (dot(g, g) < 0.5) {                                                                  // its own flame
      if (lamp) { float wall = m == 0 ? max(inside, smoothstep(0.27, 0.30, vL.y)) : 1.; e += uLamp[i].z * (nl * 0.85 + 0.15) / (dd + 0.02 * s * s) * wall * 0.5; }
      hi += shine * uLamp[i].z * pow(max(dot(N, normalize(L + V)), 0.), 90.) / dd * 5.;
    } else { e += uLamp[i].z * nl / dd * deep; hi += shine * uLamp[i].z * pow(max(dot(N, normalize(L + V)), 0.), 60.) / dd * 1.2; }
  }
  float open = mix(0.35, 1., smoothstep(0.0, 0.22, vL.y)) * deep, up = N.y * 0.5 + 0.5;
  float side = max(dot(N, normalize(vec3(-uBeam.z, 0.35, 0.25))), 0.) * uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., vP.x * uBeam.z);
  float bounce = texture(uMap, (vP.xz - MAP.xy) / MAP.zw).r * 0.16 * (1. - up) + (lamp ? lit * 0.35 * smoothstep(0.30, 0.0, vL.y) * (1. - inside) * 0.35 : 0.);
  vec3 c = alb * (GOLD * (e + bounce + uGlow * 0.16 * open + side * 2.4 * deep) + MOON * uMoon * open * (0.35 + 0.65 * up) * 0.9 + DAY * uDay * open * (0.55 + 0.75 * up) * 1.75 + uClear * open * up);
  if (uDay > 0.) {                                                                          // morning sun from the left
    float thin = m == 7 ? 0.28 : 0., toward = dot(N, SUNWARD), sunny = max(toward, 0.) * (1. - thin) + abs(toward) * thin;
    c += alb * SUN * uDay * 3.0 * sunny * mix(0.5, 1., sunOn(vP.xz)) * open;
    if (m == 7) c += lit * vec3(1.0, 0.36, 0.01) * 0.16;
  }
  // Thin clay lets a little of the flame through at the rim.
  if (m == 0) c += lit * vec3(1.0, 0.34, 0.08) * 0.55 * smoothstep(0.17, 0.30, vL.y) * (1. - inside) * (1. - vChip);
  if (m == 2) c += lit * vec3(1.0, 0.62, 0.28) * 5.;
  if (m == 1) { float rr = length(vL.xz); c += lit * vec3(1.0, 0.37, 0.055) * mix(1.25, 0.20, smoothstep(0.04, 0.40, rr)); }
  float F = 0.04 + 0.96 * grazing(dot(N, V));
  c += shine * F * (GOLD * uGlow * 0.25 + MOON * uMoon * 0.25 + DAY * uDay * 1.6) + GOLD * hi * 0.05;
  if (m >= 3) { vec3 R = reflect(-V, N); c += shine * DAY * uDay * 2.2 * smoothstep(0.82, 0.97, dot(R, normalize(vec3(-0.35, 0.86, 0.2)))); }
  c *= 1. + vState.w * 0.7;                                                                 // the lamp under the pointer
  o = vec4(c * vState.y, vState.y);
}`;

export const FLAME_VS = HEAD + `
in vec2 p; in vec4 iPlace; in vec4 iState; uniform mat4 uVP; uniform vec3 uRight, uUp; uniform float uKind, uAbove; out vec2 vL; flat out float vLit; flat out float vSeed; flat out float vSeen;
void main(){
  float s = iPlace.z, tall = (uKind < 0.5 ? 0.42 : 0.95) * s * mix(1., 0.4, uAbove); vec3 base = vec3(iPlace.x, (uKind < 0.5 ? 0.372 : 0.62) * s, iPlace.y);
  vec3 r = uRight, u = normalize(mix(vec3(0., 1., 0.), uUp, 0.45 + 0.55 * uAbove));
  vL = vec2(p.x * 0.72, mix(-0.3, 1.35, p.y * 0.5 + 0.5)); vLit = iState.x; vSeen = iState.y; vSeed = fract(iPlace.x * 0.37 + iPlace.y * 0.71);
  gl_Position = uVP * vec4(base + (r * vL.x + u * vL.y) * tall, 1.);
}`;
/** Flames over lamps; a little steam over full cups. */
export const FLAMES = HEAD + NOISE + FLAME + `
in vec2 vL; flat in float vLit; flat in float vSeed; flat in float vSeen; out vec4 o; uniform float uT, uKind;
void main(){
  if (uKind < 0.5) { vec4 f = flame(vL, vLit, vSeed, uT); o = vec4(f.rgb, f.a * 0.85) * vSeen; return; }
  vec2 q = vec2(vL.x + 0.10 * sin(vL.y * 5. - uT * 0.9 + vSeed * 6.), vL.y); float up = clamp(q.y, 0., 1.);
  float a = smoothstep(0.30, 0.0, abs(q.x) - 0.05 * up) * smoothstep(0., 0.2, up) * smoothstep(1., 0.35, up) * smoothstep(0.35, 0.75, noise(vec2(q.x * 5. + vSeed * 9., q.y * 4. - uT * 0.55)));
  a *= 0.30 * min(vLit, 1.) * vSeen; o = vec4(vec3(1.0, 0.95, 0.88) * a, a);
}`;

/** Night falls over what lies outside the window of the glasses, so there's always more table to turn to. It's Purna's
 *  violet night, not black. */
export const WINDOW = HEAD + `
in vec2 vUv; out vec4 o; uniform float uWindow, uDim, uDay;
void main(){
  vec2 q = abs(vUv * 2. - 1.); float a = smoothstep(uWindow * 1.45, uWindow * 0.86, q.x); a = mix(0.035, 1., a);
  a *= 1. - (uDay > 0. ? 0.14 : 0.45) * smoothstep(0.55, 1.15, q.y);
  o = vec4(vec3(0.0125, 0.0036, 0.0235) * (1. - a), a * uDim);
}`;

// The table in a headset, in GLSL: /play's lamps, flames, wood and light (table/shaders.ts), standing in the room, with a
// view for each eye. A headset draws straight to its display, so every surface brings the tone curve with it, and each flame
// its own soft glow (a screen gets both from one pass at the end, lib/gl.ts).
//
// A headset has millions of points to fill, twice, 72 times a second, on a phone's chip. So nothing here goes through all the
// lamps at every point: what's soft (their light and their shine on the table) is worked out in small pictures of the table
// from above, and each thing is lit by the few flames that matter to it. A round mustn't get dearer with every lamp that's
// found. scripts/cost counts what a point costs, and web-test/cost.test.ts holds it there.
import { TONE, VS } from "@/lib/gl";
import { FALLS, FLAMELIGHT, FLAMES, HEAD, MAX_ITEMS, MAX_LIT, MESH, WOOD } from "../table/shaders";

/** three.js writes the #version line itself. */
const bare = (src: string) => src.replace("#version 300 es\n", "");
const PRECISE = "precision highp float; precision highp int;";
/** Adds the tone curve to a surface. Colours carry their own cover (premultiplied), so it's taken out and put back. */
const shown = (fs: string) => `${bare(fs).replace("void main(){", "void lit(){")}${TONE}
void main(){ lit(); o.rgb = toScreen(o.rgb / max(o.a, 1e-4)) * o.a; }`;
/** For what never gets as bright as a flame: without the part of the curve that takes the colour out of the hottest light. */
const DIM = TONE.replace(/  float mx[^\n]*\n  c = mix[^\n]*\n/, "");
/** The table's own surfaces: solid, and never that bright. */
const shownDim = (fs: string) => `${bare(fs).replace("void main(){", "void lit(){")}${DIM}
void main(){ lit(); o.rgb = toScreen(o.rgb); }`;
/** The same for flames and steam, which on clear lenses show only as far as all of the thing fits (whole, below). */
const shownWhole = (fs: string) => shown(fs).replace("* o.a; }", "* o.a; o *= vWhole; }").replace(PRECISE, `${PRECISE}
flat in float vWhole;`);
/** And for a solid thing: how much of it is seen comes last, once. */
const shownThing = (fs: string) => `${bare(fs).replace("void main(){", "void lit(){").replace("o = vec4(c * vState.y, vState.y);", "o = vec4(c, 1.);").replace(PRECISE, `${PRECISE}
flat in float vWhole;`)}${TONE}
void main(){ lit(); o = vec4(toScreen(o.rgb), 1.) * (vState.y * vWhole); }`;

/** On a real table there's nothing to hide what has sunk into it. In the evening room the table's own top does (hidden, below). */
const SUNK = "void main(){ if (vP.y < -0.02) discard; lit();";
export const hidden = ([vs, fs]: string[]) => [vs, fs.replace(SUNK, "void main(){ lit();")];

const PLACED = bare(HEAD) + `
in vec3 position; in vec3 normal; uniform mat4 uVP; out vec3 vP; flat out vec3 vN; out vec3 vClip;
void main(){ vP = position; vN = normal; gl_Position = uVP * vec4(position, 1.); vClip = gl_Position.xyw; }`;

/** Where a thing stands, how it's turned, and how far it has risen or sunk. Below the table's top it isn't there.
 *
 *  Clear lenses (uAdds) show things only in the middle of what someone sees, and a whole lamp cut off by that line looks like
 *  a broken one. So there a thing comes into view all at once: when the box round it, flame and all, is inside the line.
 *  Until then it isn't drawn at all, or it would leave a dark hole of its own shape in the lamplight behind it. */
const STANDING = `
in vec4 iPlace; in vec4 iState; in vec4 iMove;                       // x, z, size; lit, seen, lean, pointed at; lift, turn
uniform mat4 uVP; uniform float uAdds; flat out float vWhole;
float whole(){
  if (uAdds < 0.5) return 1.;
  float far = 0., s = iPlace.z;
  for (int i = 0; i < 6; i++) {
    vec3 c = i < 4 ? vec3(float(i & 1) - 0.5, 0., float(i >> 1) - 0.5) : vec3(0., i == 4 ? 0.45 : 0.95, 0.);
    vec4 q = uVP * vec4(vec3(iPlace.x, max(iMove.x, 0.), iPlace.y) + c * s, 1.);
    far = max(far, q.w <= 0. ? 2. : max(abs(q.x), abs(q.y)) / q.w);
  }
  return smoothstep(1., 0.93, far);
}`;

/** Each is a [vertex shader, fragment shader]. The light on the table from above: lamplight in red, the dark under each thing's
 *  foot in green, and here also its soft shadow in the light of the room (blue), falling a little toward the person: it's
 *  what sets a thing down on a table instead of in front of a picture of one.
 *
 *  Adding up every lamp's light, past everything that stands in its way, is the dearest thing on the table. So what's there is
 *  kept (uKept), as much of it as still shines (uStill), and only the lamps that are changing are added to it (uLamp). uFeet:
 *  something has risen or sunk, so what's dark under it is worked out afresh. */
export const MAP_PASS = [bare(VS), bare(HEAD) + FALLS + `
in vec2 vUv; out vec4 o; uniform sampler2D uKept; uniform float uStill, uFeet;
void main(){
  vec2 p = MAP.xy + vUv * MAP.zw; vec4 was = texture(uKept, vUv); float e = was.r * uStill, open = was.g, soft = was.b;
  if (uFeet > 0.) {
    open = openness(p); soft = 1.;
    for (int j = 0; j < ${MAX_ITEMS}; j++) { if (j >= uM) break; vec2 k = p - uItem[j].xy - vec2(0.04, 0.10) * uItem[j].z; soft *= 1. - uItem[j].w * 0.74 * (1. - smoothstep(0.28, 0.76, length(k) / uItem[j].z)); }
  }
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break; e += lamplight(uLamp[i], p); }
  o = vec4(e, open, soft, 1.);
}`];
/** The boards, drawn once, with their finest grain already in them. Alpha is how much each fibre of it shines, over 1.6. */
export const BOARDS = [bare(VS), bare(WOOD).replace("o = vec4(sqrt(c * 3.), g * (1. - gap));", `float fine = noise(vec2(p.x * 0.7, p.y * 17.));
  o = vec4(sqrt(c * 3. * (0.86 + 0.28 * fine)), (0.55 + 0.75 * g * (1. - gap)) * (0.82 + 0.36 * fine) / 1.6);`)];
/** The part of the table that shines (cm): x from, z from, width, depth. */
export const TOP_AT = [-72, -40, 144, 81];
/** What the flames do on the polished wood, as each eye sees it, laid out on the table: the left eye's in red, the right eye's
 *  in green. It's soft, so a small picture holds all of it. And how much more the wood mirrors from the side: blue and alpha. */
export const SHINE = [bare(VS), bare(HEAD) + FLAMELIGHT + `
in vec2 vUv; out vec4 o; uniform vec3 uEyes[2];
void main(){
  vec3 p = vec3(${TOP_AT[0].toFixed(1)} + vUv.x * ${TOP_AT[2].toFixed(1)}, 0.02, ${TOP_AT[1].toFixed(1)} + vUv.y * ${TOP_AT[3].toFixed(1)}), V = normalize(uEyes[0] - p), W = normalize(uEyes[1] - p); vec2 s = vec2(0.);
  for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break;
    if (abs(p.x - uLamp[i].x) > 28. || p.z < uLamp[i].y - 26.) continue;                    // further off to the side, or behind it, a flame leaves nothing anyone could see
    vec4 f = flameFrom(uLamp[i], p); s += f.w * vec2(mirrored(V, f.xyz), mirrored(W, f.xyz)); }
  o = vec4(s, grazing(V.y), grazing(W.y));
}`];
/** How much of the room's light reaches a point on the table, or on the felt under a thing. */
const REACHES = `
float reaches(vec3 m){ return m.b * mix(1., m.g, 0.45); }`;

/** Which flames light a thing: up to three of them, by their place in uLamp (its own and the strongest on it), one by one, and
 *  all the others together, as one soft light with a shape: how it leans (vRest.xy and vPlace.w) and how it's spread round
 *  the thing (vRest.zw and vNear.w). table.ts works both out. */
export const FLAMES_EACH = 3;
const BY = `
in vec4 iNear; in vec4 iRest; flat out vec4 vNear; flat out vec4 vRest;`, LIT_BY = `
flat in vec4 vNear; flat in vec4 vRest;
float others(vec3 n){ return max(dot(vRest.xy, n.xz) + dot(vRest.zw, n.xz * n.xz) + vNear.w * n.x * n.z + vPlace.w * max(n.y, 0.), 0.); }`;
const FLAME_BY_FLAME = `for (int k = 0; k < ${FLAMES_EACH}; k++) { int i = int(vNear[k]); if (i < 0) break;`, ALL_FLAMES = `for (int i = 0; i < ${MAX_LIT}; i++) { if (i >= uN) break;`;

/** The shapes made in code. */
export const SHAPES = [bare(HEAD) + `
in vec3 aPos; in vec3 aNor; in vec2 aMat;${STANDING}${BY}
centroid out vec3 vP; centroid out vec3 vN; centroid out vec3 vL; flat out vec2 vMat; centroid out float vChip; flat out vec4 vPlace; flat out vec4 vState;
centroid out vec3 vOut;
void main(){
  if (iState.y < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = iPlace.z, a = iState.z, ca = cos(a), sa = sin(a), ct = cos(iMove.y), st = sin(iMove.y);
  vec3 p = aPos, n = aNor; vL = p;
  if (aMat.x > 4.5 && aMat.x < 5.5) p *= iState.x > 0.02 ? vec3(1., mix(0.35, 1., min(iState.x, 1.)), 1.) : vec3(0.);     // tea rises as the cup fills
  p = vec3(ct * p.x + st * p.z, p.y, ct * p.z - st * p.x); n = vec3(ct * n.x + st * n.z, n.y, ct * n.z - st * n.x); vOut = p;
  p = vec3(ca * p.x - sa * p.y, sa * p.x + ca * p.y, p.z); n = vec3(ca * n.x - sa * n.y, sa * n.x + ca * n.y, n.z);       // a small rock when a broken one is touched
  p.y += abs(sa) * 0.2;
  vP = vec3(iPlace.x, iMove.x, iPlace.y) + p * s; vN = n; vMat = aMat; vChip = aMat.y; vPlace = iPlace; vState = iState; vNear = iNear; vRest = iRest;
  gl_Position = uVP * vec4(vP, 1.); vWhole = whole(); if (vWhole < 0.004) gl_Position = vec4(2., 2., 2., 1.);
}`, shownThing(MESH).replace(PRECISE, `${PRECISE}
#define OUTWARD normalize(vec3(vOut.x, 0.0001, vOut.z))
centroid in vec3 vOut;`).replace("void lit(){", `${LIT_BY}
void lit(){`).replace(ALL_FLAMES, FLAME_BY_FLAME).replace("float open = mix(0.35, 1.,", "e += others(N) * deep; float open = mix(0.35, 1.,").replace("void main(){ lit();", SUNK)];

/** The models made in Blender. Their pictures hold colour, relief, roughness and a soft shade with no direction, so the light
 *  here can fall on them from anywhere. uWhat: 0 a lamp, 1 a daisy, 2 a cup, 3 an apple, 4 a biscuit, 5 a felt mat. */
export const MODEL = [bare(HEAD) + `
in vec3 position; in vec3 normal; in vec2 uv;${STANDING}${BY}
uniform float uWide; out vec3 vP; out vec3 vN; out vec3 vL; out vec3 vOut; out vec2 vUv; flat out vec4 vPlace; flat out vec4 vState;
void main(){
  if (iState.y < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = iPlace.z, a = iState.z, ca = cos(a), sa = sin(a), ct = cos(iMove.y), st = sin(iMove.y);
  vec3 p = position / uWide, n = normal; vL = p; vUv = uv;
  p = vec3(ct * p.x + st * p.z, p.y, ct * p.z - st * p.x); n = vec3(ct * n.x + st * n.z, n.y, ct * n.z - st * n.x); vOut = p;
  p = vec3(ca * p.x - sa * p.y, sa * p.x + ca * p.y, p.z); n = vec3(ca * n.x - sa * n.y, sa * n.x + ca * n.y, n.z);
  p.y += abs(sa) * 0.2;
  vP = vec3(iPlace.x, iMove.x, iPlace.y) + p * s; vN = n; vPlace = iPlace; vState = iState; vNear = iNear; vRest = iRest;
  gl_Position = uVP * vec4(vP, 1.); vWhole = whole(); if (vWhole < 0.004) gl_Position = vec4(2., 2., 2., 1.);
}`, shownThing(HEAD + `
in vec3 vP; in vec3 vN; in vec3 vL; in vec3 vOut; in vec2 vUv; flat in vec4 vPlace; flat in vec4 vState; out vec4 o;
uniform vec4 uLamp[${MAX_LIT}]; uniform sampler2D uMap, uBase, uRelief, uRough; uniform vec3 uEye, uBeam; uniform float uMoon, uDay, uGlow, uClear, uWhat;
${REACHES}${LIT_BY}
vec3 bumped(vec3 n, vec3 m){                                                                // relief without tangents: from how the picture lies on what's in view
  vec3 q0 = dFdx(vP), q1 = dFdy(vP); vec2 s0 = dFdx(vUv), s1 = dFdy(vUv);
  vec3 a = cross(q1, n), b = cross(n, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T, T), dot(B, B)), k = d == 0. ? 0. : inversesqrt(d);
  return normalize(T * (m.x * k) - B * (m.y * k) + n * m.z);
}
void main(){
  int what = int(uWhat + 0.5); float lit = vState.x, s = vPlace.z; vec3 V = normalize(uEye - vP), n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 orm = texture(uRough, vUv).rgb, alb = texture(uBase, vUv).rgb, N = bumped(n, texture(uRelief, vUv).xyz * 2. - 1.);
  float gloss = 1. - orm.g, high = vL.y, r = length(vL.xz), shade = mix(1., orm.r, 0.5), inside = 0., deep = 1., luma = dot(alb, vec3(0.30, 0.59, 0.11));
  if (what == 0) {                                                                          // the near wall of a bowl hides other lamps from its inside
    inside = smoothstep(0.02, -0.25, dot(n, normalize(vec3(vOut.x, 0.0001, vOut.z)))); deep = mix(1., smoothstep(0.02, 0.30, high), inside);
  }
  else if (what == 1) {                                                                     // the petals turn marigold; the heart and the stalk, each a circle on the picture, stay
    float petal = min(length(vUv - vec2(0.818, 0.182)) - 0.174, min(length(vUv - vec2(0.722, 0.470)), length(vUv - vec2(0.906, 0.470))) - 0.088);
    alb = mix(alb * mix(vec3(1.), vec3(0.72, 0.40, 0.50), lit), vec3(0.95, 0.235, 0.002) * (0.30 + 0.85 * luma), lit * smoothstep(0., 0.006, petal));
  }
  else if (what == 2) alb = mix(alb, vec3(0.90, 0.245, 0.008) * (0.35 + 2.1 * luma), lit * smoothstep(0.05, 0.16, alb.b - alb.g));   // the lilac glaze turns marigold; tea, cream and bare clay stay
  else if (what == 3) alb = mix(alb, vec3(0.90, 0.330, 0.010) * (0.55 + 2.4 * luma), lit * 0.92 * smoothstep(0.95, 1.25, alb.r / max(alb.g, 1e-3)));   // a golden apple, with its leaf still green
  else if (what == 4) {                                                                     // icing, poured on once it's found
    float an = atan(vL.z, vL.x), edge = (0.385 + 0.014 * sin(an * 5. + 1.) + 0.010 * sin(an * 9. + vPlace.x)) * smoothstep(0., 0.9, lit), iced = smoothstep(edge + 0.008, edge - 0.008, r) * smoothstep(0.55, 0.8, n.y);
    alb = mix(alb, vec3(0.92, 0.265, 0.010), iced); gloss = mix(gloss, 0.62, iced); N = normalize(mix(N, n, iced) + iced * smoothstep(edge - 0.045, edge, r) * vec3(vOut.x, 0., vOut.z) / max(r, 1e-3) * 0.6);
  }
  float e = 0., hi = 0., shiny = mix(8., 110., gloss * gloss);
  ${FLAME_BY_FLAME}
    vec3 d = vec3(uLamp[i].x, FLAME_Y * uLamp[i].w, uLamp[i].y) - vP; float dd = dot(d, d); vec2 g = uLamp[i].xy - vPlace.xy; vec3 L = d / sqrt(dd); float nl = max(dot(N, L), 0.);
    if (dot(g, g) < 0.5) { if (what == 0) e += uLamp[i].z * (nl * 0.85 + 0.15) / (dd + 0.02 * s * s) * max(inside, smoothstep(0.27, 0.30, high)) * 0.42; }
    else { e += uLamp[i].z * nl / dd * deep; hi += gloss * uLamp[i].z * pow(max(dot(N, normalize(L + V)), 0.), shiny) / dd * 1.2; }
  }
  e += others(N) * deep;
  float up = N.y * 0.5 + 0.5, open = mix(0.45, 1., smoothstep(0.0, 0.16, high)) * shade * deep;
  if (uBeam.x > 0.) e += max(dot(N, normalize(vec3(-uBeam.z, 0.35, 0.25))), 0.) * uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., vP.x * uBeam.z) * 2.4 * deep;
  vec4 on = texture(uMap, (vP.xz - MAP.xy) / MAP.zw);
  vec3 light = GOLD * (e + on.r * 0.16 * (1. - up) + uGlow * 0.16 * open) + MOON * (uMoon * 0.9 * open * (0.35 + 0.65 * up)) + uClear * open * up;
  if (uDay > 0.) light += DAY * (uDay * 1.75 * open * (0.55 + 0.75 * up)) + SUN * (uDay * 2.4 * open * max(dot(N, SUNWARD), 0.));
  vec3 c = alb * light;
  if (what == 0) {
    float oil = smoothstep(0.62, 0.85, gloss);
    c += lit * oil * vec3(1.0, 0.40, 0.055) * mix(1.15, 0.16, smoothstep(0.05, 0.36, r));                                           // light in the oil, and through the clay at the rim
    c += lit * vec3(1.0, 0.34, 0.08) * 0.42 * smoothstep(0.17, 0.32, high) * (1. - inside) * (1. - oil);
    c += lit * vec3(1.0, 0.62, 0.28) * 2.4 * smoothstep(0.31, 0.37, high) * smoothstep(0.09, 0.05, r);
  } else if (what < 5) c += alb * lit * vec3(1.0, 0.50, 0.10) * 0.55 * smoothstep(0.55, 0.0, high) + lit * vec3(1.0, 0.36, 0.01) * 0.07;   // a warm glow from below
  vec3 R = reflect(-V, N); float F = (0.04 + 0.96 * grazing(dot(N, V)) * gloss) * shade;
  c += gloss * F * (GOLD * uGlow * 0.30 + MOON * uMoon * 0.30 + DAY * uDay * 1.5) + GOLD * hi * 0.05;
  c += gloss * gloss * (DAY * uDay * 1.5 + vec3(uClear * 0.35)) * smoothstep(mix(0.45, 0.86, gloss), mix(1.05, 0.965, gloss), dot(R, normalize(vec3(-0.40, 0.84, 0.10)))) * deep;   // the window, in anything that shines
  if (what == 5) c *= reaches(on.rgb);                                                      // whatever stands on the felt shades it
  c *= 1. + vState.w * 0.45;                                                                // the one being pointed at
  o = vec4(c * vState.y, vState.y);
}`).replace("void main(){ lit();", SUNK)];

/** Flames over lamps, and steam over full cups (uKind). */
export const FLAME = [bare(HEAD) + `
in vec2 p;${STANDING}
uniform vec3 uRight, uUp; uniform float uKind; out vec2 vL; flat out float vLit; flat out float vSeed; flat out float vSeen;
void main(){
  float up_ = smoothstep(-2.4, -0.4, iMove.x);
  if (iState.x * iState.y * up_ < 0.02) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = iPlace.z, tall = (uKind < 0.5 ? 0.42 : 0.95) * s; vec3 base = vec3(iPlace.x, iMove.x + (uKind < 0.5 ? 0.372 : 0.62) * s, iPlace.y);
  vec3 u = normalize(mix(vec3(0., 1., 0.), uUp, 0.45));
  vL = vec2(p.x * 0.72, mix(-0.3, 1.35, p.y * 0.5 + 0.5)); vLit = iState.x; vSeen = iState.y * up_; vSeed = fract(iPlace.x * 0.37 + iPlace.y * 0.71);
  gl_Position = uVP * vec4(base + (uRight * vL.x + u * vL.y) * tall, 1.); vWhole = whole(); if (vWhole < 0.004) gl_Position = vec4(2., 2., 2., 1.);
}`, shownWhole(FLAMES)];

/** What a lens would add round each flame, laid over everything and never cut by the bowl. It ends where it's under half a step
 *  of the display: the rest of it was a third of all the points in view, each worked out to show nothing. */
const GLOW_ENDS = 0.75;
export const GLOW = [bare(HEAD) + `
in vec2 p;${STANDING}
uniform vec3 uRight, uUp; out vec2 vL; flat out float vLit;
void main(){
  float up_ = smoothstep(-2.4, -0.4, iMove.x);
  if (iState.x * iState.y * up_ < 0.02) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = iPlace.z; vL = p * ${GLOW_ENDS}; vLit = min(iState.x, 1.3) * iState.y * up_;
  gl_Position = uVP * vec4(vec3(iPlace.x, iMove.x + 0.60 * s, iPlace.y) + (uRight * vL.x + uUp * vL.y) * s * 1.55, 1.); vWhole = whole(); if (vWhole < 0.004) gl_Position = vec4(2., 2., 2., 1.);
}`, bare(HEAD) + `
in vec2 vL; flat in float vLit; flat in float vWhole; out vec4 o;
void main(){
  float rr = dot(vL, vL), core = exp(-rr * 30.), wide = exp(-rr * 6.5) * (1. - sqrt(rr));
  o = vec4((vec3(1.0, 0.70, 0.36) * core * 0.34 + vec3(1.0, 0.46, 0.13) * wide * 0.20) * vLit * vWhole, 0.);
}`];

/** The oiled table in the evening room: /play's wood (oiledWood, table/shaders.ts) on a night with no sun, with its light and
 *  its shine read from the pictures above. uWhich: 0 the left eye, 1 the right. */
export const TOP = [PLACED, shownDim(HEAD + REACHES + `
in vec3 vP; out vec4 o; uniform sampler2D uMap, uWood, uShine; uniform vec4 uArea; uniform vec3 uBeam; uniform float uMoon, uGlow, uWhich;
void main(){
  vec4 w = texture(uWood, (vP.xz - uArea.xy) / uArea.zw), at = texture(uShine, (vP.xz - vec2(${TOP_AT[0].toFixed(1)}, ${TOP_AT[1].toFixed(1)})) / vec2(${TOP_AT[2].toFixed(1)}, ${TOP_AT[3].toFixed(1)}));
  vec3 m = texture(uMap, (vP.xz - MAP.xy) / MAP.zw).rgb; vec2 seen = uWhich > 0.5 ? at.ga : at.rb;
  float open = m.g, beam = uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., vP.x * uBeam.z), side = (0.03 + 0.9 * seen.y) * open;
  float gold = side * (uGlow * 0.05 + beam * (1.28 * w.a - 0.2)) + seen.x * w.a * 1.6;                                              // what's mirrored
  vec3 c = w.rgb * w.rgb / 3. * (GOLD * (m.r * 1.5 + (uGlow * 0.10 + beam * 1.6) * open) + MOON * uMoon * open * 0.8) + GOLD * gold + MOON * uMoon * 0.05 * side;
  o = vec4(c * mix(1., reaches(m), 0.6), 1.);
}`)];
/** Its edges and legs. */
export const TIMBER = [PLACED, shownDim(HEAD + `
in vec3 vP; flat in vec3 vN; out vec4 o; uniform sampler2D uWood; uniform float uGlow, uMoon;
void main(){ vec4 w = texture(uWood, vec2(vP.x + vP.z, vP.y * 3.) * 0.012); o = vec4(w.rgb * w.rgb * 0.34 * (GOLD * uGlow * 0.05 + MOON * uMoon * (0.5 + 0.5 * vN.y)), 1.); }`)];

/** On the person's own table: a pool of night (uPool: how wide, how deep, how soft its edge, how dark) so what's lit can glow
 *  on a bright table too, the shadow of whatever stands there, and lamplight. All of it is soft, and none of it depends on
 *  where the eyes are, so it's painted from above, when something changes, and only laid on the table from then on.
 *  Clear lenses (uAdds) can't make anything darker: there it's the light alone, and more of it, fading out before the edge of
 *  what they can show, because light that stops at a line shows people the line. */
export const POOL = [bare(VS), bare(HEAD) + DIM + REACHES + `
in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec3 uBeam; uniform vec4 uPool; uniform vec2 uReach; uniform float uAdds;
void main(){
  vec2 p = (vUv * 2. - 1.) * uReach; vec3 m = texture(uMap, (p - MAP.xy) / MAP.zw).rgb; vec2 past = max(abs(p) - uPool.xy, 0.);
  float area = smoothstep(uPool.z, 0., length(past)), edge = smoothstep(0., 16., min(uReach.x - abs(p.x), uReach.y - abs(p.y)));
  float inMap = step(abs(p.x), 56.) * step(abs(p.y), 40.);
  float beam = uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., p.x * uBeam.z);
  float night = area * uPool.w * edge, shadow = (1. - reaches(m)) * 0.88 * inMap * edge;
  vec3 light = toScreen(GOLD * (m.r * 0.20 * inMap + beam * 0.55) * (1. + 1.6 * uAdds)) * edge;
  o = uAdds > 0.5 ? vec4(light, 0.) : vec4(light + vec3(0.085, 0.036, 0.140) * night * (1. - shadow), 1. - (1. - night) * (1. - shadow));
}`], OWN = [bare(HEAD) + `
in vec3 position; uniform mat4 uVP; uniform vec2 uReach; out vec2 vUv; out vec3 vClip;
void main(){ vUv = position.xz / uReach * 0.5 + 0.5; gl_Position = uVP * vec4(position, 1.); vClip = gl_Position.xyw; }`, bare(HEAD) + `
in vec2 vUv; in vec3 vClip; out vec4 o; uniform sampler2D uPainted; uniform float uAdds;
void main(){
  o = texture(uPainted, vUv);
  if (uAdds > 0.5) { vec2 e = smoothstep(vec2(1.), vec2(0.62), abs(vClip.xy / vClip.z)); o *= e.x * e.y; }
}`];

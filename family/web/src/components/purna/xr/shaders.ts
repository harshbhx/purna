// The table in a headset, in GLSL: /play's lamps, flames, wood and light (table/shaders.ts), standing in the room, with a
// view for each eye. A headset draws straight to its display, so every surface brings the tone curve with it, and each flame
// its own soft glow (a screen gets both from one pass at the end, lib/gl.ts).
import { TONE, VS } from "@/lib/gl";
import { FLAMELIGHT, FLAMES, HEAD, LIGHT_MAP, MESH, NOISE, SURFACES, WOOD } from "../table/shaders";

/** three.js writes the #version line itself. */
const bare = (src: string) => src.replace("#version 300 es\n", "");
const PRECISE = "precision highp float; precision highp int;";
/** Adds the tone curve to a surface. Colours carry their own cover (premultiplied), so it's taken out and put back. */
const shown = (fs: string) => `${bare(fs).replace("void main(){", "void lit(){")}${TONE}
void main(){ lit(); o.rgb = toScreen(o.rgb / max(o.a, 1e-4)) * o.a; }`;

const PLACED = bare(HEAD) + `
in vec3 position; in vec3 normal; uniform mat4 uVP; out vec3 vP; flat out vec3 vN;
void main(){ vP = position; vN = normal; gl_Position = uVP * vec4(position, 1.); }`;

/** Where a thing stands, how it's turned, and how far it has risen or sunk. Below the table's top it isn't there. */
const STANDING = `
in vec4 iPlace; in vec4 iState; in vec4 iMove;                       // x, z, size; lit, seen, lean, pointed at; lift, turn
uniform mat4 uVP;`;

/** Each is a [vertex shader, fragment shader]. */
export const MAP_PASS = [bare(VS), bare(LIGHT_MAP)], BOARDS = [bare(VS), bare(WOOD)];

/** The shapes made in code. */
export const SHAPES = [bare(HEAD) + `
in vec3 aPos; in vec3 aNor; in vec2 aMat;${STANDING}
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
  vP = vec3(iPlace.x, iMove.x, iPlace.y) + p * s; vN = n; vMat = aMat; vChip = aMat.y; vPlace = iPlace; vState = iState;
  gl_Position = uVP * vec4(vP, 1.);
}`, shown(MESH).replace(PRECISE, `${PRECISE}
#define OUTWARD normalize(vec3(vOut.x, 0.0001, vOut.z))
centroid in vec3 vOut;`).replace("void main(){ lit();", "void main(){ if (vP.y < -0.02) discard; lit();")];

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
  gl_Position = uVP * vec4(base + (uRight * vL.x + u * vL.y) * tall, 1.);
}`, shown(FLAMES)];

/** What a lens would add round each flame, laid over everything and never cut by the bowl. */
export const GLOW = [bare(HEAD) + `
in vec2 p;${STANDING}
uniform vec3 uRight, uUp; out vec2 vL; flat out float vLit;
void main(){
  float up_ = smoothstep(-2.4, -0.4, iMove.x);
  if (iState.x * iState.y * up_ < 0.02) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float s = iPlace.z; vL = p; vLit = min(iState.x, 1.3) * iState.y * up_;
  gl_Position = uVP * vec4(vec3(iPlace.x, iMove.x + 0.60 * s, iPlace.y) + (uRight * p.x + uUp * p.y) * s * 1.55, 1.);
}`, bare(HEAD) + `
in vec2 vL; flat in float vLit; out vec4 o;
void main(){
  float r = length(vL); if (r > 1.) discard;
  float core = exp(-r * r * 30.), wide = exp(-r * r * 6.5) * (1. - r);
  o = vec4((vec3(1.0, 0.70, 0.36) * core * 0.34 + vec3(1.0, 0.46, 0.13) * wide * 0.20) * vLit, 0.);
}`];

/** The oiled table in the evening room. */
export const TOP = [PLACED, shown(HEAD + NOISE + FLAMELIGHT + SURFACES + `
in vec3 vP; out vec4 o; uniform vec3 uEye;
void main(){ o = vec4(oiledWood(vP, uEye, onWood(vP, uEye), beamAt(vP.x)), 1.); }`)];
/** Its edges and legs. */
export const TIMBER = [PLACED, shown(HEAD + `
in vec3 vP; flat in vec3 vN; out vec4 o; uniform sampler2D uWood; uniform float uGlow, uMoon;
void main(){ vec4 w = texture(uWood, vec2(vP.x + vP.z, vP.y * 3.) * 0.012); o = vec4(w.rgb * w.rgb * 0.34 * (GOLD * uGlow * 0.05 + MOON * uMoon * (0.5 + 0.5 * vN.y)), 1.); }`)];

/** On the person's own table: a pool of night (uPool: how wide, how deep, how soft its edge, how dark) so what's lit can glow
 *  on a bright table too, the shadow of whatever stands there, and lamplight. */
export const OWN = [PLACED, bare(HEAD) + TONE + `
in vec3 vP; out vec4 o; uniform sampler2D uMap; uniform vec3 uBeam; uniform vec4 uPool; uniform vec2 uReach;
void main(){
  vec2 m = texture(uMap, (vP.xz - MAP.xy) / MAP.zw).rg, past = max(abs(vP.xz) - uPool.xy, 0.);
  float area = smoothstep(uPool.z, 0., length(past)), edge = smoothstep(0., 16., min(uReach.x - abs(vP.x), uReach.y - abs(vP.z)));
  float inMap = step(abs(vP.x), 56.) * step(abs(vP.z), 40.);
  float beam = uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., vP.x * uBeam.z);
  float dark = max(area * uPool.w, (1. - m.g) * 0.62 * inMap) * edge;
  o = vec4(toScreen(GOLD * (m.r * 0.20 * inMap + beam * 0.55)) * edge + vec3(0.085, 0.036, 0.140) * dark, dark);
}`];

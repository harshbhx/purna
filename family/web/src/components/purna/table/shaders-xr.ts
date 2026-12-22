// The same lamps, flames, wood and wall for a headset, where three.js places them in the room and each eye has its own
// view of them. A headset draws straight to its display, so every surface brings the tone curve with it, and each flame
// its own soft glow (a screen gets both from one pass at the end, lib/gl.ts).
import { TONE, VS } from "@/lib/gl";
import { FLAMELIGHT, FLAMES, FLAME_VS, HEAD, LIGHT_MAP, MESH, MESH_VS, NOISE, SURFACES, WOOD } from "./shaders";

/** three.js writes the #version line itself. */
const bare = (src: string) => src.replace("#version 300 es\n", "");
/** Adds the tone curve to a surface. Colours carry their own cover (premultiplied), so it's taken out and put back. */
const shown = (fs: string) => `${bare(fs).replace("void main(){", "void lit(){")}${TONE}
void main(){ lit(); o.rgb = toScreen(o.rgb / max(o.a, 1e-4)) * o.a; }`;
/** Only lit lamps have a flame and a glow. */
const ifLit = (vs: string) => bare(vs).replace("void main(){", "void main(){ if (iState.x < 0.02) { gl_Position = vec4(2., 2., 2., 1.); return; }");

const PLACED = bare(HEAD) + `
in vec3 position; in vec3 normal; uniform mat4 uVP; out vec3 vP; flat out vec3 vN;
void main(){ vP = position; vN = normal; gl_Position = uVP * vec4(position, 1.); }`;

/** Each is a [vertex shader, fragment shader]. */
export const XR_MAP = [bare(VS), bare(LIGHT_MAP)], XR_BOARDS = [bare(VS), bare(WOOD)];
export const XR_MESH = [bare(MESH_VS), shown(MESH)];
export const XR_FLAMES = [ifLit(FLAME_VS), shown(FLAMES)];

/** What a lens would add round each flame, laid over everything and never cut by the bowl. */
export const XR_GLOW = [ifLit(HEAD + `
in vec2 p; in vec4 iPlace; in vec4 iState; uniform mat4 uVP; uniform vec3 uRight, uUp; out vec2 vL; flat out float vLit;
void main(){
  float s = iPlace.z; vL = p; vLit = min(iState.x, 1.3);
  gl_Position = uVP * vec4(vec3(iPlace.x, 0.60 * s, iPlace.y) + (uRight * p.x + uUp * p.y) * s * 1.55, 1.);
}`), bare(HEAD) + `
in vec2 vL; flat in float vLit; out vec4 o;
void main(){
  float r = length(vL); if (r > 1.) discard;
  float core = exp(-r * r * 30.), wide = exp(-r * r * 6.5) * (1. - r);
  o = vec4((vec3(1.0, 0.70, 0.36) * core * 0.34 + vec3(1.0, 0.46, 0.13) * wide * 0.20) * vLit, 0.);
}`];

/** The oiled table in the evening room. */
export const XR_WOOD = [PLACED, shown(HEAD + NOISE + FLAMELIGHT + SURFACES + `
in vec3 vP; out vec4 o; uniform vec3 uEye;
void main(){ o = vec4(oiledWood(vP, uEye, onWood(vP, uEye), beamAt(vP.x)), 1.); }`)];

/** Walls, floor and ceiling, seen from inside, and the table's edges and legs (uKind 1). */
export const XR_ROOM = [PLACED, shown(HEAD + NOISE + FLAMELIGHT + SURFACES + `
in vec3 vP; flat in vec3 vN; out vec4 o; uniform float uKind;
void main(){
  vec3 p = vP, n = uKind > 0.5 ? vN : -vN, c; float near = onWall(p, n);
  if (uKind > 0.5) {
    vec4 w = texture(uWood, vec2(p.x + p.z, p.y * 3.) * 0.012);
    c = w.rgb * w.rgb * 0.34 * (GOLD * uGlow * 0.05 + MOON * uMoon * (0.5 + 0.5 * n.y) + DAY * uDay * 1.6);
  } else if (n.y > 0.5) {                                                                   // the same boards underfoot, in the table's shadow
    vec4 w = texture(uWood, p.zx * 0.0043); float clear = smoothstep(70., 200., length(p.xz));
    c = w.rgb * w.rgb * 0.30 * (GOLD * (near * clear + uGlow * 0.03) + MOON * uMoon * mix(0.35, 1., clear) + DAY * uDay * 2.);
  } else if (n.y < -0.5) c = vec3(0.17, 0.15, 0.13) * (GOLD * (near + uGlow * 0.03) + MOON * uMoon * 0.08 + DAY * uDay * 3.6);
  else {
    bool back = n.z > 0.5; float up = p.y + 30.;                                            // the moonlit window falls on the wall you face
    c = limeWall(back ? p.xy : p.zy, back ? vec2(p.x + 118. + p.y * 0.18, p.y - 6.) / 4.4 : vec2(-9.), max(p.y, 0.), near, 0.);
    vec3 day = vec3(0.56, 0.51, 0.45) * DAY * uDay * mix(1.15, 1.75, smoothstep(190., -190., p.x));    // cups and apples stand in daylight from the left
    c = mix(c, day * (0.93 + 0.07 * noise(p.xy * 0.03)), smoothstep(0.1, 0.3, uDay)) * mix(0.55, 1., smoothstep(-45., 40., up));
  }
  o = vec4(c, 1.);
}`)];

/** On the person's own table: a little dusk (uField.z, for lamps), the shadow of what stands there, and lamplight, laid
 *  over whatever the table looks like. */
export const XR_OWN = [PLACED, bare(HEAD) + TONE + `
in vec3 vP; out vec4 o; uniform sampler2D uMap; uniform vec3 uBeam, uField;
void main(){
  vec2 m = texture(uMap, (vP.xz - MAP.xy) / MAP.zw).rg, past = max(abs(vP.xz) - uField.xy, 0.);
  float area = smoothstep(17., 0., length(past)), edge = smoothstep(0., 20., min(56. - abs(vP.x), 40. - abs(vP.z)));
  float beam = uBeam.x * smoothstep(uBeam.y + 16., uBeam.y - 16., vP.x * uBeam.z);
  o = vec4(toScreen(GOLD * (m.r * 0.20 + beam * 0.55)) * edge, max(area * uField.z, (1. - m.g) * 0.62 * edge));
}`];

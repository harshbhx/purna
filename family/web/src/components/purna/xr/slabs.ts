// Panels and pills: real slabs with round corners and a rounded front edge, all in one draw. One shape serves every size:
// the corners keep their radius and only the straight parts between them stretch.
import { BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, Vector3, Vector4, type Matrix4 } from "three";
import { rgb } from "./marks";

const ROUND = 9;                                 // steps round each corner
const BEND = [0, 30, 60, 90];                    // the front edge, from the side (0) to the face (90), in degrees
/** How round the front edge is (cm). */
const EDGE = 0.5;

function slabGeometry(): InstancedBufferGeometry {
  const way: number[] = [], ring: number[] = [], index: number[] = [];
  // Round the outline: the corner it belongs to, then the way out from that corner's middle.
  const outline: [number, number, number, number][] = [];
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let i = 0; i < ROUND; i++) { const a = ((from + (90 * i) / (ROUND - 1)) * Math.PI) / 180; outline.push([sx, sy, Math.cos(a), Math.sin(a)]); }
  }
  const n = outline.length, add = (inset: number, down: number, face: number, nz: number) => { const at = way.length / 4; for (const o of outline) { way.push(...o); ring.push(inset, down, face, nz); } return at; };
  const back = add(0, 0, -1, 0), rings = [back, ...BEND.map((d) => { const a = (d * Math.PI) / 180; return add(1 - Math.cos(a), 1 - Math.sin(a), 1, Math.sin(a)); })];
  for (let q = 0; q < rings.length - 1; q++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rings[q] + i, b = rings[q] + j, c = rings[q + 1] + i, d = rings[q + 1] + j; index.push(a, b, d, a, d, c); }
  // The face and the back: every point joined to the middle.
  for (const [face, nz] of [[1, 1], [-1, -1]]) {
    const mid = way.length / 4;
    way.push(0, 0, 0, 0);
    ring.push(0, 0, face, nz);
    const rim = face > 0 ? rings[rings.length - 1] : add(0, 0, -1, -1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(...(face > 0 ? [mid, rim + i, rim + j] : [mid, rim + j, rim + i])); }
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute("aWay", new BufferAttribute(new Float32Array(way), 4));
  g.setAttribute("aRing", new BufferAttribute(new Float32Array(ring), 4));
  g.setIndex(index);
  return g;
}

const VS = `precision highp float;
uniform mat4 projectionMatrix, modelViewMatrix;
in vec4 aWay; in vec4 aRing; in vec4 iO; in vec4 iX; in vec4 iY; in vec4 iSize; in vec4 iFill; in vec4 iRim; in vec4 iNow;
out vec3 vQ; out vec3 vN; out vec3 vL; flat out vec4 vSize; flat out vec4 vFill; flat out vec4 vRim; flat out vec4 vNow; flat out float vSeen;
void main(){
  if (iO.w < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float b = min(${EDGE.toFixed(2)}, iSize.z), r = iSize.w;
  vec3 q = vec3(aWay.xy * (iSize.xy - r) + aWay.zw * (r - b * aRing.x), aRing.z * (iSize.z - b * aRing.y));
  float nz = aRing.w; vec3 n = vec3(aWay.zw * sqrt(max(0., 1. - nz * nz)), nz);
  vec3 X = iX.xyz, Y = iY.xyz, Z = cross(X, Y) / max(length(X), 1e-4);
  vQ = q; vL = n; vN = normalize(X * n.x + Y * n.y + Z * n.z); vSize = iSize; vFill = iFill; vRim = iRim; vNow = iNow; vSeen = iO.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(iO.xyz + X * q.x + Y * q.y + Z * q.z, 1.);
}`;

const FS = `precision highp float;
in vec3 vQ; in vec3 vN; in vec3 vL; flat in vec4 vSize; flat in vec4 vFill; flat in vec4 vRim; flat in vec4 vNow; flat in float vSeen; out vec4 o;
uniform vec4 uOver[3]; uniform vec4 uHeld[3]; uniform vec3 uSun; uniform float uAdds;
float box(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  float d = -box(vQ.xy, vSize.xy, vSize.w), px = fwidth(d) + 1e-4, up = vQ.y / vSize.y, across = vQ.x / vSize.x;
  float face = smoothstep(0.55, 0.98, vL.z), sun = face < 1. ? max(dot(normalize(vN), uSun), 0.) : 0.;       // only its round edge catches any
  vec3 c = vFill.rgb; float a = vFill.a;
  if (vNow.w < 0.5) {                                                                       // night glass
    c *= mix(0.80, 1.22, smoothstep(-1., 1., up));
    for (int i = 0; i < 3; i++) {                                                           // each button's shadow on it, longer the higher it stands
      vec4 b = uOver[i];
      vec2 q = vQ.xy - b.xy, far = abs(q) - b.zw;
      if (b.z > 0. && max(far.x, far.y) < 2.) {                                             // it ends within 2 cm of the button
        float lift = uHeld[i].x, s = box(q - vec2(0.10, -0.45) * (0.6 + lift), b.zw, min(b.w, uHeld[i].y));
        c *= 1. - 0.55 * uHeld[i].z * smoothstep(0.9 + 0.8 * lift, -0.7, s);
      }
    }
    if (d < 0.13 + px) c = mix(c, vRim.rgb, smoothstep(0.13 + px, 0.13 - px * 0.5, d) * face * vRim.a);
    if (vSize.y - vQ.y < 9.) c += vec3(0.78, 0.64, 0.94) * exp(-(vSize.y - vQ.y) / 1.5) * (0.62 - 0.38 * across) * 0.17 * face;   // light from the left, caught along the top
    if (face < 1.) c += (1. - face) * (vec3(0.80, 0.68, 0.98) * sun * 0.42);
    a = mix(min(1., a + 0.06), a, face);
  } else {                                                                                  // a pill
    float point = vNow.x, press = vNow.y, off = vNow.z;
    c *= mix(0.94, 1.06, smoothstep(-1., 1., up)) * (1. - 0.10 * press);
    c += (1. - face) * (sun * 0.30 - 0.10 - 0.10 * max(-vL.y, 0.));
    float edge = 0.10 + 0.16 * uAdds;                                                       // a line of light has to do on clear lenses what a dark face does elsewhere
    c = mix(c, vRim.rgb, (1. - smoothstep(edge, edge + px + 0.16, d)) * face * vRim.a);
    c = mix(c, mix(vec3(1.0, 0.84, 0.50), vec3(1.), vNow.w - 1.), (1. - smoothstep(0.12, 0.40 + px, d)) * point * 0.95);   // pointed at: its edge lights up
    c += point * 0.05;
    c = mix(c, vec3(0.20, 0.13, 0.28), off * 0.75);
  }
  o = vec4(clamp(c, 0., 1.) * a, a) * vSeen;
}`;

/** One slab. Its frame is a matrix whose x is right, y is up along the slab's face, and z comes out of it. */
export class Slab {
  constructor(private s: Slabs, private i: number) {}
  /** Its middle and its size (in the frame's units); `deep` is front to back, `round` its corners. */
  at(f: Matrix4, x: number, y: number, z: number, w: number, h: number, deep: number, round: number): this {
    const e = f.elements, o = this.i * 4, { O, X, Y, S } = this.s;
    for (let k = 0; k < 3; k++) { O[o + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; X[o + k] = e[k]; Y[o + k] = e[4 + k]; }
    S[o] = w / 2; S[o + 1] = h / 2; S[o + 2] = deep / 2; S[o + 3] = Math.min(round, w / 2, h / 2);
    this.s.moved = true;
    return this;
  }
  seen(a: number): this { const o = this.i * 4 + 3; if (this.s.O[o] !== a) { this.s.O[o] = a; this.s.moved = true; } return this; }
  /** Its colour and its edge's, each with how solid they are. */
  skin(fill: readonly number[], solid: number, rim: readonly number[], edge: number): this {
    const o = this.i * 4, { F, R } = this.s;
    F.set(fill, o); F[o + 3] = solid; R.set(rim, o); R[o + 3] = edge;
    this.s.moved = true;
    return this;
  }
  /** Pointed at, pressed and switched off, each 0 to 1; and what it is: 0 a panel, 1 the main pill's white edge comes later, 2 now. */
  now(point: number, press: number, off: number, kind: number): this {
    const o = this.i * 4, { N } = this.s;
    if (N[o] !== point || N[o + 1] !== press || N[o + 2] !== off || N[o + 3] !== kind) { N[o] = point; N[o + 1] = press; N[o + 2] = off; N[o + 3] = kind; this.s.moved = true; }
    return this;
  }
}

/** Night glass, the material (docs/02-DESIGN.md §9). */
export const GLASS = {
  panel: rgb("#1f1030"), solid: 0.92, hair: rgb("#c8a9f0"), hairline: 0.35,
  main: rgb("#ffb11a"), mainRim: rgb("#ffd27a"), night: rgb("#2a1140"),
  pill: rgb("#3b1f58"), pillRim: rgb("#c8a9f0"),
  /** On clear lenses, where dark letters would be holes with the room behind them: white ones on a marigold edge. */
  glow: rgb("#6b4300"), glowRim: rgb("#ffb11a"),
  white: [1, 1, 1] as const, soft: rgb("#cdbfe0"), marigold: rgb("#ffb11a"), lilac: rgb("#c8a9f0"), violet: rgb("#5b2f8f"),
};

export class Slabs {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  readonly O: Float32Array; readonly X: Float32Array; readonly Y: Float32Array; readonly S: Float32Array; readonly F: Float32Array; readonly R: Float32Array; readonly N: Float32Array;
  moved = true;
  private all: InstancedBufferAttribute[] = [];
  private used = 0;
  /** The buttons that throw a shadow on the glass: where they are on it, how high they stand, their corners, how much they show. */
  readonly over = [new Vector4(), new Vector4(), new Vector4()];
  readonly held = [new Vector4(), new Vector4(), new Vector4()];

  /** `adds`: through clear lenses, which can only add light. */
  constructor(private room: number, order: number, readonly adds = false) {
    const g = slabGeometry(), slot = (name: string) => {
      const a = new InstancedBufferAttribute(new Float32Array(room * 4), 4);
      a.setUsage(35048);                                                                    // DYNAMIC_DRAW
      g.setAttribute(name, a);
      this.all.push(a);
      return a.array as Float32Array;
    };
    this.O = slot("iO");
    this.X = slot("iX");
    this.Y = slot("iY");
    this.S = slot("iSize");
    this.F = slot("iFill");
    this.R = slot("iRim");
    this.N = slot("iNow");
    g.instanceCount = 0;
    const m = new RawShaderMaterial({
      name: "panels and buttons", glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, transparent: true, premultipliedAlpha: true,
      uniforms: { uOver: { value: this.over }, uHeld: { value: this.held }, uSun: { value: new Vector3(-0.42, 0.86, 0.3).normalize() }, uAdds: { value: adds ? 1 : 0 } },
    });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }
  take(): Slab {
    if (this.used >= this.room) throw new Error("no room for another slab");
    this.mesh.geometry.instanceCount = this.used + 1;
    return new Slab(this, this.used++);
  }
  flush() {
    if (!this.moved) return;
    this.moved = false;
    let any = false;
    for (let i = 3; i < this.used * 4 && !any; i += 4) any = this.O[i] >= 0.004;
    this.mesh.visible = any;
    if (any) for (const a of this.all) a.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

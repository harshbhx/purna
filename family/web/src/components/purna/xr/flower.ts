// The flower of a round, growing out of the middle of the table: the same one as on the page (lib/flower.ts), with real
// petals. One for each thing that was there, in the direction it stood. A petal that was found opens, marigold on the left
// and white on the right, in the order they were found; one that wasn't stays a thin outline lying on the table.
import { BufferAttribute, BufferGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, RawShaderMaterial } from "three";
import { petalFor, petalSize, type Petal } from "@/lib/flower";
import { pxPerCm } from "@/lib/xr-size";
import { settle, smooth, toward } from "./ease";
import type { Mark, Marks } from "./marks";
import type { Sheet } from "./sheet";
import { GLASS } from "./slabs";

/** From tip to tip (cm), and how many petals it can have: 20 on the fullest table. */
export const ACROSS = 34, MOST = 24;
const R = ACROSS / 2, FLORETS = 190;
/** Petals open one after another, this far apart at most; the whole flower takes about three seconds, however many. */
const EACH = 0.24, ALL = 2.6, OPENS = 0.62;

const VS = `precision highp float;
uniform mat4 projectionMatrix, modelViewMatrix; uniform float uFrom;
in vec3 position; in vec3 normal; in vec2 aOn; in vec4 iPetal; in vec2 iWay;                 // angle, side (0 left, 1 right), open, its own small lean; seen, order
out vec3 vP; out vec3 vN; out vec2 vOn; flat out vec4 vPetal; flat out float vSeen; out vec3 vEye;
void main(){
  if (iPetal.z * iWay.x < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float open = iPetal.z, k = 0.25 + 0.75 * open, up = (1. - open) * 1.35 + iPetal.w * 0.05, roll = iPetal.w * 0.07;
  vec3 p = position, n = normal;
  p.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * p.xy; n.xy = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * n.xy;
  vec2 q = vec2(p.y - 1.1, p.z - uFrom) * k; float c = cos(up), s = sin(up);                 // it opens from the heart, like a hand
  p = vec3(p.x * k, 1.1 + q.x * c + q.y * s, uFrom + q.y * c - q.x * s); n = vec3(n.x, n.y * c + n.z * s, n.z * c - n.y * s);
  float a = iPetal.x, ca = cos(a), sa = sin(a);                                              // away from the person, then round clockwise
  vP = vec3(p.x * ca + p.z * sa, p.y, p.x * sa - p.z * ca); vN = vec3(n.x * ca + n.z * sa, n.y, n.x * sa - n.z * ca);
  vOn = aOn; vPetal = iPetal; vSeen = iWay.x;
  mat3 m = mat3(modelViewMatrix); vEye = -(modelViewMatrix[3].xyz * m) / dot(m[0], m[0]);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
}`;
const LIT = `
vec3 lightOn(vec3 n, vec3 v, vec3 body, vec3 deep, float thin){
  vec3 L = normalize(vec3(-0.55, 0.78, 0.18)), S = normalize(vec3(0.6, 0.5, 0.6));
  float key = dot(n, L), wrap = clamp(key * 0.6 + 0.4, 0., 1.), back = pow(clamp(-key * 0.7 + 0.35, 0., 1.), 1.5) * thin;
  vec3 c = mix(deep, body, smoothstep(0.05, 0.90, wrap)) * (0.58 + 0.44 * wrap);
  c += body * back * 0.30 + vec3(0.42, 0.34, 0.62) * max(dot(n, S), 0.) * 0.10;               // some light comes through; the room's violet from the right
  float rim = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
  return c + vec3(1.0, 0.93, 0.86) * (pow(max(dot(n, normalize(L + v)), 0.), 26.) * 0.10 + rim * 0.12);
}`;
const FS = `precision highp float;
in vec3 vP; in vec3 vN; in vec2 vOn; flat in vec4 vPetal; flat in float vSeen; in vec3 vEye; out vec4 o; uniform float uLit;${LIT}
void main(){
  vec3 v = normalize(vEye - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
  float along = vOn.x, across = vOn.y, right = vPetal.y;
  // Two soft folds along it, and fine lines between them.
  float fold = exp(-pow((abs(across) - 0.36) / 0.10, 2.)) * smoothstep(0.02, 0.2, along) * smoothstep(1.0, 0.6, along), fine = 0.5 + 0.5 * sin(across * 46.);
  vec3 gold = mix(vec3(0.93, 0.42, 0.02), vec3(1.0, 0.655, 0.07), smoothstep(0.0, 0.62, along)); gold = mix(gold, vec3(1.0, 0.72, 0.20), smoothstep(0.70, 1.0, along) * 0.7);
  vec3 white = mix(vec3(0.76, 0.64, 0.92), vec3(1.0, 0.985, 0.965), smoothstep(0.0, 0.62, along));
  vec3 body = mix(gold, white, right), deep = mix(vec3(0.78, 0.31, 0.02), vec3(0.58, 0.48, 0.78), right);
  body *= 1. - 0.12 * fold - 0.03 * fine * smoothstep(1.0, 0.4, along);
  vec3 c = lightOn(n, v, body, deep, 1.);
  float heart = exp(-along * 5.5);                                                           // the heart's shade, and the light it holds
  c *= 1. - 0.34 * heart;
  c += mix(vec3(1.0, 0.46, 0.04) * 0.17, vec3(0.95, 0.90, 1.0) * 0.05, right) * uLit * (0.55 + 0.45 * along);
  o = vec4(min(c, 1.), 1.) * vSeen;
}`;
const HEART_VS = `precision highp float;
uniform mat4 projectionMatrix, modelViewMatrix; uniform float uHeart, uRound;
in vec3 position; in vec3 normal; in vec4 iAt;                                               // x and z from its middle (0 to 1), size, how near the rim
out vec3 vP; out vec3 vN; flat out float vRim; out float vTop; out vec3 vEye;
void main(){
  if (uHeart < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float rr = dot(iAt.xy, iAt.xy), y = 1.0 + (2.35 * pow(max(0., 1. - rr), 0.62) - 0.25 * exp(-rr * 9.)) * uHeart;
  vec3 out_ = normalize(vec3(iAt.x * 0.9, 0.75, iAt.y * 0.9)), side = normalize(cross(out_, vec3(0., 0., 1.))), fwd = cross(side, out_);
  vec3 p = (side * position.x + out_ * position.y + fwd * position.z) * iAt.z * (0.4 + 0.6 * uHeart);
  vP = vec3(iAt.x * uRound, y - (1. - uHeart) * 3.4, iAt.y * uRound) + p; vN = side * normal.x + out_ * normal.y + fwd * normal.z; vRim = iAt.w; vTop = position.y;
  mat3 m = mat3(modelViewMatrix); vEye = -(modelViewMatrix[3].xyz * m) / dot(m[0], m[0]);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.);
}`;
const HEART_FS = `precision highp float;
in vec3 vP; in vec3 vN; flat in float vRim; in float vTop; in vec3 vEye; out vec4 o;${LIT}
void main(){
  if (vP.y < 0.) discard;
  vec3 v = normalize(vEye - vP), n = normalize(vN);
  vec3 violet = mix(vec3(0.17, 0.07, 0.27), vec3(0.30, 0.15, 0.44), vTop), gold = mix(vec3(0.78, 0.36, 0.03), vec3(1.0, 0.76, 0.22), vTop);
  vec3 c = lightOn(n, v, mix(violet, gold, vRim), mix(vec3(0.08, 0.03, 0.14), vec3(0.45, 0.17, 0.02), vRim), 0.2) * mix(0.62, 1.12, vTop);
  o = vec4(min(c, 1.), 1.);
}`;

/** A petal as a sheet of points, open: narrow where it leaves the heart, round at the end, a soft arch between, its edges
 *  curling up near the heart and down at the tip. Its outline is the page's petal, point for point. */
export function petalSheet(n: number): BufferGeometry {
  const { r0, r1, w } = petalSize(n), k = R / 50, from = r0 * k, wide = w * k, to = r1 * k, cap = to - wide, L = 22, W = 12;
  const pos: number[] = [], on: number[] = [], index: number[] = [];
  for (let i = 0; i <= L; i++) {
    // Two thirds of the rows go to the body and the rest round the end, where the outline turns fastest.
    const u = i / 14, turn = ((i - 14) / (L - 14)) * (Math.PI / 2), b = 1 - u;
    const r = i <= 14 ? from + (cap - from) * (3 * b * b * u * 0.34 + 3 * b * u * u * 0.7 + u ** 3) : cap + wide * Math.sin(turn);
    const half = Math.max(0.02, i <= 14 ? wide * (3 * b * b * u * 0.5 + 3 * b * u * u + u ** 3) : wide * Math.cos(turn)), q = (r - from) / (to - from);
    for (let j = 0; j <= W; j++) {
      const s = (j / W) * 2 - 1, curl = 0.42 * (1 - smooth(q * 1.5)) - 0.20 * smooth((q - 0.45) * 1.9);
      const fold = 0.12 * Math.exp(-(((Math.abs(s) - 0.36) / 0.14) ** 2)) * Math.sin(Math.PI * Math.min(1, q * 1.1));
      pos.push(half * s, Math.max(0.3, 1.1 + 2.2 * Math.sin(Math.PI * Math.min(1, q * 0.94 + 0.04) ** 0.82) - 0.45 * q + curl * s * s * half - fold), r);
      on.push(q, s);
      if (i < L && j < W) { const p = i * (W + 1) + j, t = p + W + 1; index.push(p, t, t + 1, p, t + 1, p + 1); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aOn", new BufferAttribute(new Float32Array(on), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** One small bead of the heart: a dome with six sides. */
function bead(): BufferGeometry {
  const pos: number[] = [0, 1, 0], index: number[] = [];
  for (const [r, y] of [[0.62, 0.72], [0.95, 0.1]]) for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; pos.push(r * Math.cos(a), y, r * Math.sin(a)); }
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; index.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 7 + j, 1 + i, 7 + j, 7 + i); }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export class Flower {
  readonly group = new Group();
  /** When it started to grow (seconds), or -1. */
  private from = -1;
  private petals: Petal[] = [];
  private found: Petal[] = [];
  private sheet: InstancedBufferGeometry; private heart: InstancedBufferGeometry;
  private petal: InstancedBufferAttribute; private way: InstancedBufferAttribute;
  private pm: RawShaderMaterial; private hm: RawShaderMaterial;
  private meshes: Mesh[];
  private lines: Mark[]; private shades: Mark[]; private pools: [Mark, Mark];
  private shown = 0; private going = false;
  private each = EACH;

  /** `flat`: what lies on the table, in the order it's taken, so shadows and light come before the outlines. */
  constructor(private sheet_: Sheet, flat: Marks, private calm: boolean) {
    this.sheet = new InstancedBufferGeometry();
    this.petal = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    this.way = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
    this.heart = new InstancedBufferGeometry();
    const b = bead(), at = new Float32Array(FLORETS * 4);
    this.heart.setAttribute("position", b.getAttribute("position"));
    this.heart.setAttribute("normal", b.getAttribute("normal"));
    this.heart.setIndex(b.getIndex());
    // Beads in a daisy's own order: each a golden angle on from the last.
    for (let i = 0; i < FLORETS; i++) {
      const q = (i + 0.5) / FLORETS, r = Math.sqrt(q) * 0.98, a = i * 2.399963;
      at.set([r * Math.cos(a), r * Math.sin(a), 0.26 + 0.14 * Math.sin(Math.PI * Math.min(1, q * 1.15)), smooth((q - 0.66) / 0.16)], i * 4);
    }
    this.heart.setAttribute("iAt", new InstancedBufferAttribute(at, 4));
    this.heart.instanceCount = FLORETS;
    this.pm = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uFrom: { value: 3 }, uLit: { value: 0 } }, side: 2, transparent: false });
    this.hm = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: HEART_VS, fragmentShader: HEART_FS, uniforms: { uHeart: { value: 0 }, uRound: { value: 3 } } });
    this.meshes = [new Mesh(this.sheet, this.pm), new Mesh(this.heart, this.hm)];
    for (const m of this.meshes) { m.frustumCulled = false; m.renderOrder = 1; m.visible = false; this.group.add(m); }
    this.pools = [flat.take(), flat.take()];
    this.shades = Array.from({ length: MOST }, () => flat.take());
    this.lines = Array.from({ length: MOST }, () => flat.take());
  }

  /** Starts it growing. */
  grow(petals: Petal[], t: number) {
    const n = petals.length, size = petalSize(n), g = petalSheet(n), k = R / 50;
    for (const a of ["position", "normal", "aOn"]) this.sheet.setAttribute(a, g.getAttribute(a));
    this.sheet.setIndex(g.getIndex());
    this.sheet.setAttribute("iPetal", this.petal);
    this.sheet.setAttribute("iWay", this.way);
    this.sheet.instanceCount = n;
    this.petals = petals;
    this.found = petals.filter((p) => p.found).sort((a, b) => a.at - b.at);
    this.each = this.calm ? 0 : Math.min(EACH, ALL / Math.max(1, this.found.length));
    this.pm.uniforms.uFrom.value = size.r0 * k;
    this.hm.uniforms.uRound.value = size.r0 * k + 0.75;
    petals.forEach((p, i) => {
      this.petal.setXYZW(i, (p.angle * Math.PI) / 180, p.side === "R" ? 1 : 0, 0, Math.sin(i * 12.9898) * 0.9);
      this.way.setXY(i, 0, p.at);
    });
    // The outlines and the shadows are drawn on the sheet, for this many petals, and laid on the table.
    const long = (size.r1 - size.r0) * k, wide = size.w * 2 * k, px = pxPerCm(70), pad = 0.7;
    const line = this.sheet_.cut(`outline|${n}`, (wide + pad * 2) * px, (long + pad * 2) * px, (c) => {
      c.scale(px, px);
      c.translate(pad - (50 - size.w) * k, pad - (50 - size.r1) * k);
      c.scale(k, k);
      c.lineWidth = n > 16 ? 0.95 : 1.15;
      c.lineCap = "round";
      c.setLineDash(n > 16 ? [2.4, 2.4] : [3.4, 3.2]);
      c.stroke(new Path2D(petalFor(n)));
    });
    const soft = 5, shade = this.sheet_.cut(`shade|${n}`, (wide + 5) * soft, (long + 5) * soft, (c) => {
      c.filter = `blur(${soft * 0.8}px)`;
      c.scale(soft, soft);
      c.translate(2.5 - (50 - size.w) * k, 2.5 - (50 - size.r1) * k);
      c.scale(k, k);
      c.fill(new Path2D(petalFor(n)));
    });
    const glow = this.sheet_.cut("soft", 128, 128, (c) => { const f = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 8; i++) { const v = i / 8; f.addColorStop(v, `rgba(255,255,255,${(1 - v * v) ** 2 * (1 - v * 0.35)})`); } c.fillStyle = f; c.fillRect(0, 0, 128, 128); });
    const mid = ((size.r0 + size.r1) / 2) * k, flat = LYING;
    petals.forEach((p, i) => {
      const a = (p.angle * Math.PI) / 180, x = Math.sin(a) * mid, y = Math.cos(a) * mid;
      if (p.found) this.shades[i].cut(shade).ink([0.03, 0.01, 0.06]).at(flat, x + 0.9, y - 0.5, 0.05, wide + 5, long + 5, a).alpha(0);
      else this.lines[i].cut(line).ink([1, 1, 1]).at(flat, x, y, 0.12, wide + pad * 2, long + pad * 2, a).alpha(0);
    });
    this.pools[0].cut(glow).ink(GLASS.marigold).glow(1).at(flat, -9, 0, 0.04, 46, 46);
    this.pools[1].cut(glow).ink([0.80, 0.74, 1.0]).glow(1).at(flat, 9, 0, 0.04, 42, 42);
    this.from = t;
    this.shown = 1;
    this.going = false;
  }

  /** How long it takes from the first petal to the last outline (seconds). */
  get lasts() { return 0.45 + this.each * this.found.length + OPENS + 0.35; }
  /** Opens every petal that's still to come, for someone who doesn't want to wait. */
  hurry(t: number) { this.from = Math.min(this.from, t - this.lasts); }
  /** How many petals have opened by now, for their sound. */
  opened(t: number): number { return this.from < 0 ? 0 : Math.min(this.found.length, Math.max(0, Math.floor((t - this.from - 0.45) / Math.max(1e-3, this.each)) + 1)); }
  petalAt(i: number): Petal { return this.found[i]; }
  sink() { this.going = true; }

  update(t: number, dt: number) {
    const on = this.from >= 0 && this.shown > 0;
    this.meshes[0].visible = on && this.found.length > 0;
    this.meshes[1].visible = on;
    if (!on) return;
    if (this.going) this.shown = toward(this.shown, 0, dt / 0.4);
    const s = t - this.from, seen = settle(this.shown);
    const heart = this.calm ? settle(s / 0.4) : settle(s / 0.5);
    this.hm.uniforms.uHeart.value = heart * seen;
    let left = 0, right = 0;
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      const open = p.found ? settle((s - 0.45 - p.at * this.each) / (this.calm ? 0.4 : OPENS)) : 0;
      this.petal.setZ(i, p.found ? open * seen : 0);
      this.way.setX(i, 1);
      if (p.found) { this.shades[i].alpha(open * seen * 0.5); if (p.side === "L") left += open; else right += open; }
      else this.lines[i].alpha(settle((s - this.lasts + 0.35) / 0.35) * seen * 0.92);
    }
    this.petal.needsUpdate = this.way.needsUpdate = true;
    this.pm.uniforms.uLit.value = seen;
    this.pools[0].alpha(Math.min(1, left / 3) * 0.42 * seen);
    this.pools[1].alpha(Math.min(1, right / 3) * 0.20 * seen);
    if (this.shown <= 0) this.clear();
  }
  clear() {
    this.from = -1;
    this.shown = 0;
    for (const m of [...this.lines, ...this.shades, ...this.pools]) m.alpha(0);
    for (const m of this.meshes) m.visible = false;
  }
  dispose() { this.sheet.dispose(); this.heart.dispose(); this.pm.dispose(); this.hm.dispose(); }
}

/** A frame for something lying on the table, in the table's own centimetres: x right, y away from the person, z up from it.
 *  `tilt` (radians) raises its far edge, so it faces the person more. */
export function lying(x = 0, z = 0, lift = 0, tilt = 0): Matrix4 {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return new Matrix4().set(1, 0, 0, x, 0, s, c, lift, 0, -c, s, z, 0, 0, 0, 1);
}
const LYING = lying();

// The flower of a round, growing out of the middle of the table: the same one as on the page (lib/flower.ts), with real
// petals. One for each thing that was there, in the direction it stood. A petal that was found opens, marigold on the left
// and white on the right, in the order they were found; one that wasn't stays a thin outline lying on the table.
import { BufferAttribute, BufferGeometry, DoubleSide, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, RawShaderMaterial } from "three";
import { flowerOf, petalFor, petalSize, type Petal } from "@/lib/flower";
import type { SessionJson } from "@/lib/types";
import { pxPerCm, stretch } from "@/lib/xr-size";
import { between, settle, smooth, toward } from "./ease";
import type { Mark } from "./marks";
import { dot, soft } from "./pieces";
import { GLASS } from "./slabs";
import type { Stage } from "./stage";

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
  float open = iPetal.z, k = 0.25 + 0.75 * open, up = (1. - open) * 1.35 + iPetal.w * 0.04 + 0.20 * max(0., cos(iPetal.x)), roll = iPetal.w * 0.07;   // the far ones lift a little, to be seen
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
 *  curling up near the heart and falling away further out. Its outline is the page's petal, point for point. */
export function petalSheet(n: number): BufferGeometry {
  const { r0, r1, w } = petalSize(n), k = R / 50, from = r0 * k, wide = w * k, to = r1 * k, cap = to - wide, L = 22, W = 12;
  const pos: number[] = [], on: number[] = [], index: number[] = [];
  // Along the middle it rises from the heart and settles again; from there its edges fall away evenly, round the end too.
  const arch = Math.max(0.8, (0.5 * wide - 0.7) / 0.77), fall = 0.7 + 0.77 * arch - 0.5 * wide;
  for (let i = 0; i <= L; i++) {
    // Two thirds of the rows go to the body and the rest round the end, where the outline turns fastest.
    const u = i / 14, turn = ((i - 14) / (L - 14)) * (Math.PI / 2), b = 1 - u;
    const r = i <= 14 ? from + (cap - from) * (3 * b * b * u * 0.34 + 3 * b * u * u * 0.7 + u ** 3) : cap + wide * Math.sin(turn);
    const half = Math.max(0.02, i <= 14 ? wide * (3 * b * b * u * 0.5 + 3 * b * u * u + u ** 3) : wide * Math.cos(turn)), q = (r - from) / (to - from);
    for (let j = 0; j <= W; j++) {
      const s = (j / W) * 2 - 1, x = half * s, off = (x * x + Math.max(0, r - cap) ** 2) / wide, curl = between(0.42, -0.5, smooth(q * 1.5));
      const fold = 0.12 * Math.exp(-(((Math.abs(s) - 0.36) / 0.14) ** 2)) * Math.sin(Math.PI * Math.min(1, q * 1.1));
      pos.push(x, Math.max(0.3, 1.1 + arch * Math.sin(Math.PI * 0.72 * q ** 0.8) - fall * q + curl * off - fold), r);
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

/** Where the count of a side lies, from the middle of the table (cm), and how big its figures and its word are. Through a
 *  phone or a narrow view there's no room beside the flower, so both lie in front of it. */
const COUNT = { out: ACROSS / 2 + 11.4, size: 6, word: 3.2 }, PHONE = { k: 0.52, out: 8.6, front: 4.4 }, NARROW = { k: 0.6, out: 9, front: 5.2 }, GAP = 0.6;
/** After it has opened, a petal that's still missing breathes once, slowly (seconds). */
const BREATH = 2.8;

export class Flower {
  readonly group = new Group();
  /** When it started to grow (seconds), or -1. */
  private from = -1;
  private petals: Petal[] = [];
  private found: Petal[] = [];
  private sheet = new InstancedBufferGeometry(); private heart = new InstancedBufferGeometry();
  private petal = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private way = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
  private pm: RawShaderMaterial; private hm: RawShaderMaterial;
  private meshes: Mesh[];
  private lines: Mark[]; private shades: Mark[]; private pools: [Mark, Mark];
  private counts: { number: Mark; word: Mark; dot: Mark }[];
  private line = { x: 0, y: 0, mid: 0 };
  private shown = 0; private going = false; private sung = 0; private rung = false;
  private each = EACH;
  /** How big it is in this view, beside its usual size. */
  private size = 1;

  constructor(private s: Stage) {
    const b = bead(), at = new Float32Array(FLORETS * 4), { flat } = s;
    for (const a of ["position", "normal"]) this.heart.setAttribute(a, b.getAttribute(a));
    this.heart.setIndex(b.getIndex());
    // Beads in a daisy's own order: each a golden angle on from the last. The ones at the rim are gold.
    for (let i = 0; i < FLORETS; i++) {
      const q = (i + 0.5) / FLORETS, r = Math.sqrt(q) * 0.98, a = i * 2.399963;
      at.set([r * Math.cos(a), r * Math.sin(a), 0.26 + 0.14 * Math.sin(Math.PI * Math.min(1, q * 1.15)), smooth((q - 0.66) / 0.16)], i * 4);
    }
    this.heart.setAttribute("iAt", new InstancedBufferAttribute(at, 4));
    this.heart.instanceCount = FLORETS;
    this.pm = new RawShaderMaterial({ name: "petals", glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uFrom: { value: 3 }, uLit: { value: 0 } }, side: DoubleSide });
    this.hm = new RawShaderMaterial({ name: "the flower's heart", glslVersion: GLSL3, vertexShader: HEART_VS, fragmentShader: HEART_FS, uniforms: { uHeart: { value: 0 }, uRound: { value: 3 } } });
    this.meshes = [new Mesh(this.sheet, this.pm), new Mesh(this.heart, this.hm)];
    for (const m of this.meshes) { m.frustumCulled = false; m.renderOrder = 1; m.visible = false; this.group.add(m); }
    this.pools = [flat.take(), flat.take()];
    this.shades = Array.from({ length: MOST }, () => flat.take());
    this.lines = Array.from({ length: MOST }, () => flat.take());
    this.counts = [0, 1].map(() => ({ number: flat.take(), word: flat.take(), dot: flat.take().cut(dot(s.sheet)) }));
  }

  /** Starts it growing, from a round's record. `down`: how far below the eyes the table is (cm), for the letters lying on it. */
  grow(round: SessionJson, t: number, down: number) {
    const petals = flowerOf(round), n = petals.length, size = petalSize(n), k = R / 50, { sheet } = this.s, g = petalSheet(n), z = (this.size = this.s.phone ? 1 : this.s.fit.flower);
    this.group.scale.setScalar(z);
    this.sheet.dispose();
    for (const a of ["position", "normal", "aOn"]) this.sheet.setAttribute(a, g.getAttribute(a));
    this.sheet.setIndex(g.getIndex());
    this.sheet.setAttribute("iPetal", this.petal);
    this.sheet.setAttribute("iWay", this.way);
    this.sheet.instanceCount = n;
    this.petals = petals;
    this.found = petals.filter((p) => p.found).sort((a, b) => a.at - b.at);
    this.each = this.s.calm ? 0 : Math.min(EACH, ALL / Math.max(1, this.found.length));
    this.pm.uniforms.uFrom.value = size.r0 * k;
    this.hm.uniforms.uRound.value = size.r0 * k + 0.75;
    petals.forEach((p, i) => { this.petal.setXYZW(i, rad(p.angle), p.side === "R" ? 1 : 0, 0, Math.sin(i * 12.9898) * 0.9); this.way.setXY(i, 0, p.at); });

    // The outlines and the shadows are drawn on the sheet, for this many petals, and laid on the table.
    const long = (size.r1 - size.r0) * k, wide = size.w * 2 * k, fine = pxPerCm(70), pad = 0.7, few = 5, blur = 2.5, path = new Path2D(petalFor(n));
    const outline = sheet.cut(`outline|${n}`, (wide + pad * 2) * fine, (long + pad * 2) * fine, (c) => {
      c.scale(fine, fine);
      c.translate(pad - (50 - size.w) * k, pad - (50 - size.r1) * k);
      c.scale(k, k);
      c.lineWidth = n > 16 ? 0.95 : 1.15;
      c.lineCap = "round";
      c.setLineDash(n > 16 ? [2.4, 2.4] : [3.4, 3.2]);
      c.stroke(path);
    });
    const shade = sheet.cut(`shade|${n}`, (wide + blur * 2) * few, (long + blur * 2) * few, (c) => {
      c.filter = `blur(${few * 0.8}px)`;
      c.scale(few, few);
      c.translate(blur - (50 - size.w) * k, blur - (50 - size.r1) * k);
      c.scale(k, k);
      c.fill(path);
    });
    this.line = { x: (wide + pad * 2) * z, y: (long + pad * 2) * z, mid: ((size.r0 + size.r1) / 2) * k * z };
    petals.forEach((p, i) => {
      const a = rad(p.angle), x = Math.sin(a) * this.line.mid, y = Math.cos(a) * this.line.mid;
      if (p.found) this.shades[i].cut(shade).ink([0.03, 0.01, 0.06]).at(LYING, x + 0.9 * z, y - 0.5 * z, 0.05, (wide + blur * 2) * z, (long + blur * 2) * z, a).alpha(0);
      else { this.lines[i].cut(outline).ink(GLASS.white).alpha(0); this.lay(i, 1); }
    });
    this.pools[0].cut(soft(sheet)).ink(GLASS.marigold).glow(1).at(LYING, -9 * z, 0, 0.04, 46 * z, 46 * z);
    this.pools[1].cut(soft(sheet)).ink([0.80, 0.74, 1.0]).glow(1).at(LYING, 9 * z, 0, 0.04, 42 * z, 42 * z);
    const { leftHits, leftTotal, rightHits, rightTotal } = round.near, longest = [[leftHits, leftTotal], [rightHits, rightTotal]].map(([a, b]) => this.s.words.count(a, b)).sort((a, b) => b.length - a.length)[0];
    this.write(0, leftHits, leftTotal, down, longest);
    this.write(1, rightHits, rightTotal, down, longest);
    this.from = t;
    this.shown = 1;
    this.sung = 0;
    this.going = this.rung = false;
  }
  /** An outline in its place, a little bigger or smaller. */
  private lay(i: number, by: number) { const a = rad(this.petals[i].angle), { x, y, mid } = this.line; this.lines[i].at(LYING, Math.sin(a) * mid, Math.cos(a) * mid, 0.12, x * by, y * by, a); }

  /** "2 of 6" and its side, lying beside the flower and turned a little toward the person, so they read from the chair.
   *  `longest`: the longer of the two counts, because both are as big as each other. */
  private write(side: 0 | 1, found: number, of: number, down: number, longest: string) {
    const { sheet, words, phone, fit } = this.s, c = this.counts[side], figures = { face: "display", weight: 820 } as const, name = { face: "text", weight: 600 } as const;
    const half = Math.max(sheet.wide(longest, figures) * COUNT.size, ...[words.left, words.right].map((t) => sheet.wide(t, name) * COUNT.word + 2.8)) / 2, ahead = phone ? PHONE : COUNT.out + half > fit.near ? NARROW : null;
    // In front of the flower they're as big as both eyes can see the whole of, with a gap between them.
    const k = ahead ? Math.min(ahead.k, (fit.counts - GAP) / 2 / half) : 1, size = COUNT.size * k, small = COUNT.word * k, x = (side ? 1 : -1) * (ahead ? Math.min(ahead.out, fit.counts - half * k) : COUNT.out), front = ahead ? -R * this.size - ahead.front : 0, turn = Math.atan2(x, 65) * 0.55, tall = stretch(down, 62), fine = pxPerCm(74);
    const number = sheet.word(words.count(found, of), figures, size * fine), word = sheet.word(side ? words.right : words.left, name, small * fine);
    const put = (m: Mark, along: number, up: number, w: number, h: number) => m.at(LYING, x + Math.cos(turn) * along + Math.sin(turn) * up, front + Math.cos(turn) * up - Math.sin(turn) * along, 0.14, w, h, turn).alpha(0);
    put(c.number.cut(number).ink(GLASS.white), 0, 0, number.wide * size, (number.h / number.size) * size * tall);
    put(c.word.cut(word).ink(GLASS.soft), 1.4 * k, -4.6 * k * tall, word.wide * small, (word.h / word.size) * small * tall);
    put(c.dot.ink(side ? GLASS.white : GLASS.marigold), (1.4 - 1.5) * k - (word.wide * small) / 2, -4.7 * k * tall, 2 * k, 2 * k * tall);
  }

  /** How long it takes until the last petal is open (seconds). */
  private get opens() { return 0.45 + this.each * this.found.length + OPENS; }
  /** The petals are open and the outlines are there: time for the words. */
  ready(t: number) { return this.from >= 0 && t - this.from > this.opens + 0.35; }
  /** Opens every petal that's still to come, for someone who doesn't want to wait. */
  hurry(t: number) { this.from = Math.min(this.from, t - this.opens); this.sung = this.found.length; }
  sink() { this.going = true; }

  update(t: number, dt: number) {
    const on = this.from >= 0 && this.shown > 0, { calm, sound } = this.s;
    this.meshes[0].visible = on && this.found.length > 0;
    this.meshes[1].visible = on;
    if (!on) return;
    if (this.going) this.shown = toward(this.shown, 0, dt / 0.4);
    const s = t - this.from, seen = settle(this.shown);
    this.hm.uniforms.uHeart.value = settle(s / 0.5) * seen;
    let left = 0, right = 0;
    const breath = (s - this.opens - 1.1) / BREATH, breathing = breath > 0 && breath < 1 ? Math.sin(Math.PI * breath) ** 2 : 0;
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i], open = p.found ? settle((s - 0.45 - p.at * this.each) / (calm ? 0.4 : OPENS)) : 0;
      this.petal.setZ(i, open * seen);
      this.way.setX(i, 1);
      if (p.found) { this.shades[i].alpha(open * seen * 0.5); if (p.side === "L") left += open; else right += open; }
      else {
        if (breathing && !calm) this.lay(i, 1 + 0.07 * breathing);
        this.lines[i].alpha(settle((s - this.opens) / 0.35) * seen * (0.78 + (calm ? -0.4 : 0.22) * breathing));
      }
    }
    this.petal.needsUpdate = this.way.needsUpdate = true;
    this.pm.uniforms.uLit.value = seen;
    this.pools[0].alpha(Math.min(1, left / 3) * 0.42 * seen);
    this.pools[1].alpha(Math.min(1, right / 3) * 0.20 * seen);
    const said = settle((s - this.opens - 0.2) / 0.4) * seen;
    for (const c of this.counts) { c.number.alpha(said); c.word.alpha(said); c.dot.alpha(said); }
    // A quiet note for each petal, a little higher each time, and a warm one once the flower is whole.
    if (this.sung < this.found.length && s > 0.45 + this.sung * this.each) { const a = rad(this.found[this.sung].angle); if (!calm || !this.sung) sound.petal(this.sung, Math.sin(a) * 12, -Math.cos(a) * 12); this.sung++; }
    if (!this.rung && this.found.length && s > this.opens - 0.15) { this.rung = true; sound.bloom(); }
    if (this.shown <= 0) this.clear();
  }
  private clear() {
    this.from = -1;
    for (const m of [...this.lines, ...this.shades, ...this.pools, ...this.counts.flatMap((c) => [c.number, c.word, c.dot])]) m.alpha(0);
    for (const m of this.meshes) m.visible = false;
  }
  dispose() { this.sheet.dispose(); this.heart.dispose(); this.pm.dispose(); this.hm.dispose(); }
}

const rad = (deg: number) => (deg * Math.PI) / 180;
/** A frame for something lying on the table, in the table's own centimetres: x right, y away from the person, z up from it.
 *  `tilt` (radians) raises its far edge, so it faces the person more. */
export function lying(x = 0, z = 0, lift = 0, tilt = 0): Matrix4 {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return new Matrix4().set(1, 0, 0, x, 0, s, c, lift, 0, -c, s, z, 0, 0, 0, 1);
}
const LYING = lying();

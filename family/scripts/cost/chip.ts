// A graphics chip that draws nothing and counts everything. It takes the place of three.js's renderer: given a scene, it runs
// each shader (glsl.ts) where a headset would, finds which points of the picture each draw really covers, nearest things in
// front, and adds up the work. A grid of points stands for the whole picture, so a screen takes about a second.
import { DoubleSide, BackSide, Matrix4, type BufferAttribute, type Camera, type InterleavedBufferAttribute, type Mesh, type Object3D, type RawShaderMaterial, type Scene, type WebGLRenderTarget } from "three";
import { shader, since, type Shader, type Value, type Work } from "./glsl";

/** What one draw asks of the chip, for one eye's picture. */
export interface Draw extends Work {
  name: string;
  /** Points of the picture it's worked out for, and how many of those the chip works out besides: it always takes four points
   *  at a time, so small triangles cost more than they cover. */
  points: number; beside: number;
  triangles: number; corners: number;
  /** Sums, hard ones and all, for each corner of a triangle. */
  corner: number;
}
/** Work that isn't part of the picture: the map of light, worked out when something changes. */
export interface Pass extends Work { name: string; points: number }

/** The size of one eye's picture. */
export interface Picture { width: number; height: number }

const shaders = new Map<string, Shader>();
const read = (src: string): Shader => { let s = shaders.get(src); if (!s) shaders.set(src, (s = shader(src))); return s; };
/** A picture nobody has looked into: half of everything. What it holds hardly changes what a point costs. */
const grey = () => [0.5, 0.5, 0.5, 1];
/** At most this many of a draw's points are really worked out, evenly spread; the rest cost what they cost on average. */
const TRIED = 260;
const WIDTH: Record<string, number> = { float: 1, vec2: 2, vec3: 3, vec4: 4 };

/** A uniform as the shader reader takes it. */
function plain(v: any): Value {
  if (v === null || v === undefined || v.isTexture) return grey;
  if (typeof v === "number" || typeof v === "boolean") return v;
  if (Array.isArray(v)) return v.map(plain) as Value;
  if (v.elements) return [...v.elements];
  if (v.isColor) return [v.r, v.g, v.b];
  return typeof v.w === "number" ? [v.x, v.y, v.z, v.w] : typeof v.z === "number" ? [v.x, v.y, v.z] : [v.x, v.y];
}
type Attribute = BufferAttribute | InterleavedBufferAttribute;
function reader(a: Attribute): (i: number) => number | number[] {
  const { array, stride, offset } = "data" in a && a.isInterleavedBufferAttribute ? { array: a.data.array, stride: a.data.stride, offset: a.offset } : { array: (a as BufferAttribute).array, stride: a.itemSize, offset: 0 }, n = a.itemSize;
  return n === 1 ? (i) => array[i * stride + offset] : (i) => { const o = i * stride + offset, v = new Array<number>(n); for (let k = 0; k < n; k++) v[k] = array[o + k]; return v; };
}

/** Draws `scene` as `camera` sees it, and says what each draw costs. `step`: how many points apart the grid's are. */
export function count(scene: Scene, camera: Camera, picture: Picture, nameOf: (m: Mesh) => string, step = 8, renderer: unknown = null): Draw[] {
  const W = Math.ceil(picture.width / step), H = Math.ceil(picture.height / step), depth = new Float32Array(W * H).fill(1), out: Draw[] = [], meshes: Mesh[] = [];
  scene.traverseVisible((o: Object3D) => { const m = o as Mesh; if (m.isMesh && (m.material as RawShaderMaterial).isRawShaderMaterial) meshes.push(m); });
  // Solid things first, then what's laid over them, each by its own order: as three.js does it.
  const see = (m: Mesh) => (m.material as RawShaderMaterial).transparent;
  meshes.sort((a, b) => Number(see(a)) - Number(see(b)) || a.renderOrder - b.renderOrder || a.id - b.id);
  for (const m of meshes) {
    const material = m.material as RawShaderMaterial, g = m.geometry, many = (m as unknown as { isInstancedMesh?: boolean; count: number; instanceMatrix: Attribute });
    const instances = many.isInstancedMesh ? many.count : ((g as unknown as { instanceCount?: number }).instanceCount ?? 1), usable = instances === Infinity ? 1 : instances;
    if (!usable) continue;
    m.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, m.matrixWorld);
    m.onBeforeRender(renderer as never, scene, camera, g, material, null as never);
    const vs = read(material.vertexShader), fs = read(material.fragmentShader), given: Record<string, Value> = {};
    for (const [k, u] of Object.entries(material.uniforms)) given[k] = plain(u.value);
    Object.assign(given, { projectionMatrix: [...camera.projectionMatrix.elements], modelViewMatrix: [...m.modelViewMatrix.elements], viewMatrix: [...camera.matrixWorldInverse.elements], modelMatrix: [...m.matrixWorld.elements] });
    // The corners, one instance at a time.
    const index = g.getIndex(), corners = g.getAttribute(vs.ins[0].name)?.count ?? 0, own = vs.ins.filter((q) => q.name !== "instanceMatrix").map((q) => { const a = g.getAttribute(q.name) as Attribute & { isInstancedBufferAttribute?: boolean }; if (!a) throw new Error(`${nameOf(m)}: nothing to read "${q.name}" from`); return { name: q.name, at: reader(a), each: !!a.isInstancedBufferAttribute }; });
    const matrices = many.isInstancedMesh ? reader(Object.assign(Object.create(many.instanceMatrix), { itemSize: 16 })) : null;
    const hand = fs.ins.filter((q) => !q.flat), all = fs.ins, wide = hand.map((q) => WIDTH[q.type]), floats = wide.reduce((a, b) => a + b, 0);
    let points = 0, covered = 0, beside = 0, triangles = 0, started = 0;
    const tries: { given: Record<string, Value> }[] = [];
    let every = 1;
    since(vs); since(fs);
    const front = material.side === BackSide ? -1 : 1, both = material.side === DoubleSide, test = material.depthTest, write = material.depthWrite;
    for (let i = 0; i < usable; i++) {
      const at: number[][] = new Array(corners), carried: Float64Array[] = new Array(corners), flats: Record<string, Value>[] = new Array(corners), v: Record<string, Value> = { ...given };
      for (const q of own) if (q.each) v[q.name] = q.at(i);
      if (matrices) v.instanceMatrix = matrices(i) as number[];
      let gone = true;
      for (let c = 0; c < corners; c++) {
        for (const q of own) if (!q.each) v[q.name] = q.at(c);
        const r = vs.run(v)!, p = r.gl_Position as number[];
        at[c] = p;
        started++;
        if (Math.abs(p[0]) <= p[3] && Math.abs(p[1]) <= p[3]) gone = false;
        const f = new Float64Array(floats);
        let o = 0;
        for (let h = 0; h < hand.length; h++) { const x = r[hand[h].name] as number | number[] | undefined; if (typeof x === "number") f[o++] = x; else for (let k = 0; k < wide[h]; k++) f[o++] = x ? x[k] : 0; }
        carried[c] = f;
        flats[c] = r;
        if (c === 0 && p[0] === 2 && p[1] === 2 && p[3] === 1) { gone = true; break; }        // put away: every corner of it is off the picture
      }
      if (gone && !at[corners - 1]) continue;
      const n = index ? index.count : corners;
      for (let t = 0; t + 2 < n; t += 3) {
        const [a, b, c] = index ? [index.getX(t), index.getX(t + 1), index.getX(t + 2)] : [t, t + 1, t + 2];
        triangles++;
        // Cut off what's behind the eye.
        let poly = [a, b, c].map((k) => ({ p: at[k], f: carried[k] }));
        if (poly.some((q) => q.p[3] < 1e-3)) {
          const kept: typeof poly = [];
          for (let k = 0; k < 3; k++) {
            const q = poly[k], r = poly[(k + 1) % 3], qi = q.p[3] >= 1e-3, ri = r.p[3] >= 1e-3;
            if (qi) kept.push(q);
            if (qi !== ri) { const s = (1e-3 - q.p[3]) / (r.p[3] - q.p[3]); kept.push({ p: q.p.map((x, j) => x + (r.p[j] - x) * s), f: q.f.map((x, j) => x + (r.f[j] - x) * s) }); }
          }
          poly = kept;
        }
        for (let k = 2; k < poly.length; k++) {
          const q = [poly[0], poly[k - 1], poly[k]], x = q.map((e) => ((e.p[0] / e.p[3]) * 0.5 + 0.5) * W), y = q.map((e) => ((e.p[1] / e.p[3]) * 0.5 + 0.5) * H), area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
          if (!area || (!both && area * front < 0)) continue;
          const x0 = Math.max(0, Math.ceil(Math.min(...x) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(...x) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(...y) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(...y) - 0.5));
          if (Math.max(...x) < 0 || Math.min(...x) > W || Math.max(...y) < 0 || Math.min(...y) > H) continue;
          // Four points at a time: how many of the chip's squares of four it touches, on average, at the picture's own size.
          const size = (Math.abs(area) / 2) * step * step, across = (Math.min(W, Math.max(...x)) - Math.max(0, Math.min(...x))) * step, tall = (Math.min(H, Math.max(...y)) - Math.max(0, Math.min(...y))) * step;
          beside += Math.min(3 * size, across + tall + 1);
          covered += Math.min(size, across * tall);
          for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
            const X = px + 0.5, Y = py + 0.5, w1 = ((X - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (Y - y[0])) / area, w2 = ((x[1] - x[0]) * (Y - y[0]) - (X - x[0]) * (y[1] - y[0])) / area, w0 = 1 - w1 - w2;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            const z = [w0, w1, w2].reduce((s, w, j) => s + (w * q[j].p[2]) / q[j].p[3], 0) * 0.5 + 0.5, o = py * W + px;
            if (z < 0 || z > 1 || (test && z > depth[o] + 1e-7)) continue;
            if (write) depth[o] = z;
            points++;
            if (points % every) continue;
            const one = 1 / q.reduce((s, e, j) => s + [w0, w1, w2][j] / e.p[3], 0), r: Record<string, Value> = { ...given, ...flats[c], gl_FrontFacing: area > 0, gl_FragCoord: [X * step, Y * step, z, 1 / one] };
            let f = 0;
            for (let h = 0; h < hand.length; h++) { const val = Array.from({ length: wide[h] }, () => { const s = (([w0, w1, w2][0] * q[0].f[f]) / q[0].p[3] + ([w0, w1, w2][1] * q[1].f[f]) / q[1].p[3] + ([w0, w1, w2][2] * q[2].f[f]) / q[2].p[3]) * one; f++; return s; }); r[hand[h].name] = wide[h] === 1 ? val[0] : val; }
            tries.push({ given: r });
            if (tries.length >= TRIED * 2) { for (let j = 0; j < TRIED; j++) tries[j] = tries[j * 2 + 1]; tries.length = TRIED; every *= 2; }
          }
        }
      }
    }
    const corner = started ? (vs.work.sums + vs.work.hard) / started : 0;
    for (const q of tries) fs.run(q.given);
    const w = since(fs), tried = Math.max(1, tries.length), carriedIn = all.reduce((a, q) => a + WIDTH[q.type], 0), real = points * step * step;
    out.push({ name: nameOf(m), points: real, beside: covered ? (beside / covered) * real : 0, triangles, corners: started, corner, sums: w.sums / tried + carriedIn, hard: w.hard / tried, reads: w.reads / tried });
  }
  return out;
}

/** What it costs to fill a picture of its own size, once. */
export function fill(scene: Scene, into: WebGLRenderTarget, nameOf: (m: Mesh) => string): Pass[] {
  const out: Pass[] = [];
  scene.traverseVisible((o) => {
    const m = o as Mesh, material = m.material as RawShaderMaterial;
    if (!m.isMesh || !material.isRawShaderMaterial) return;
    const fs = read(material.fragmentShader), given: Record<string, Value> = {};
    for (const [k, u] of Object.entries(material.uniforms)) given[k] = plain(u.value);
    since(fs);
    const n = 15;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) fs.run({ ...given, vUv: [(x + 0.5) / n, (y + 0.5) / n] });
    const w = since(fs);
    out.push({ name: nameOf(m), points: into.width * into.height, sums: w.sums / (n * n), hard: w.hard / (n * n), reads: w.reads / (n * n) });
  });
  return out;
}

/** A camera for one eye, from how far it sees to each side (degrees). */
export function eyeOf(left: number, right: number, up: number, down: number, near = 0.05, far = 60): Matrix4 {
  const [l, r, u, d] = [left, right, up, down].map((a) => Math.tan((a * Math.PI) / 180) * near);
  return new Matrix4().makePerspective(-l, r, u, -d, near, far);
}

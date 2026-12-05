// SpecsFrame: a Spectacles-style glasses frame for the demo person, built as swept tubes (no boxes):
// two rounded-rectangle lens rings, a bridge between them and two thin temple arms that run back to the ears.
// Units are the demo's own (the same size the old box glasses had, so DemoBitmoji's placement and scale stay as tuned).
// The frame is a dark matte charcoal. On the Preview (an additive display) a dark colour is only visible when it
// replaces the pixel, so DemoBitmoji draws it opaque and after the avatar, and it then reads dark against the bright face.
// x is right, y is up, the face looks down -z, the temples run toward +z.

const LIGHT = [-0.35, 0.85, 0.4];
const FRAME = [0.2, 0.21, 0.25];

interface Raw {
  pos: number[][];
  nrm: number[][];
  col: number[][];
  idx: number[];
}

function norm(v: number[]): number[] {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a: number[], b: number[]): number[] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot(a: number[], b: number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Sweep a round tube of `radius` along `path`; `up` fixes the side the first cross-section faces (it is carried along the path). */
function tube(raw: Raw, path: number[][], radius: number | number[], seg: number, closed: boolean, up: number[]) {
  const L = norm(LIGHT);
  const n = path.length;
  const base = raw.pos.length;
  let N = norm(up);
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    const wrapA = closed ? path[(i - 1 + n) % n] : a;
    const wrapB = closed ? path[(i + 1) % n] : b;
    const T = norm([wrapB[0] - wrapA[0], wrapB[1] - wrapA[1], wrapB[2] - wrapA[2]]);
    const k = dot(N, T);
    N = norm([N[0] - T[0] * k, N[1] - T[1] * k, N[2] - T[2] * k]); // parallel transport: keep N perpendicular to the path
    const B = cross(T, N);
    const r = typeof radius === "number" ? radius : radius[i];
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const nn = [N[0] * Math.cos(th) + B[0] * Math.sin(th), N[1] * Math.cos(th) + B[1] * Math.sin(th), N[2] * Math.cos(th) + B[2] * Math.sin(th)];
      raw.pos.push([path[i][0] + nn[0] * r, path[i][1] + nn[1] * r, path[i][2] + nn[2] * r]);
      raw.nrm.push(nn);
      const shade = 0.55 + 0.45 * Math.max(0, dot(nn, L));
      raw.col.push([FRAME[0] * shade, FRAME[1] * shade, FRAME[2] * shade, 1]);
    }
  }
  const rings = closed ? n : n - 1;
  for (let i = 0; i < rings; i++) {
    const i2 = (i + 1) % n;
    for (let j = 0; j < seg; j++) {
      const j2 = (j + 1) % seg;
      const a = base + i * seg + j, b = base + i * seg + j2, c = base + i2 * seg + j2, d = base + i2 * seg + j;
      raw.idx.push(a, b, c, a, c, d);
    }
  }
}

/** A rounded rectangle (a superellipse, so the corners are soft) in the xy plane at depth z, as a closed loop. */
function roundedRect(cx: number, cy: number, hw: number, hh: number, z: number, points: number): number[][] {
  const out: number[][] = [];
  const p = 3.2; // exponent: 2 is an ellipse, larger is squarer
  for (let i = 0; i < points; i++) {
    const th = (i / points) * Math.PI * 2;
    const c = Math.cos(th), s = Math.sin(th);
    out.push([cx + hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), cy + hh * Math.sign(s) * Math.pow(Math.abs(s), 2 / p), z]);
  }
  return out;
}

export function buildSpecsFrame(): RenderMesh {
  const raw: Raw = { pos: [], nrm: [], col: [], idx: [] };
  const R = 0.36; // frame thickness
  // Lens rings (a little taller at the outer corner, like the real frame's wing).
  tube(raw, roundedRect(-4.2, 0.4, 3.15, 1.95, 0, 40), R, 8, true, [0, 0, 1]);
  tube(raw, roundedRect(4.2, 0.4, 3.15, 1.95, 0, 40), R, 8, true, [0, 0, 1]);
  // Bridge: a shallow arc over the nose.
  const bridge: number[][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8;
    bridge.push([-1.05 + 2.1 * u, 1.2 + 0.45 * Math.sin(Math.PI * u), 0.05]);
  }
  tube(raw, bridge, 0.3, 8, false, [0, 0, 1]);
  // Temple arms: out from the hinge, straight back to the ear, a soft bend down behind it.
  for (const sx of [-1, 1]) {
    const arm: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const z = 0.4 + u * 12.5;
      const y = 1.35 - 0.2 * u - (u > 0.75 ? 2.6 * Math.pow((u - 0.75) / 0.25, 2) : 0);
      arm.push([sx * (7.4 + 0.45 * u), y, z]);
    }
    tube(raw, arm, 0.27, 7, false, [0, 1, 0]);
  }
  const builder = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
  ]);
  builder.topology = MeshTopology.Triangles;
  builder.indexType = MeshIndexType.UInt16;
  for (let i = 0; i < raw.pos.length; i++) {
    builder.appendVerticesInterleaved([raw.pos[i][0], raw.pos[i][1], raw.pos[i][2], raw.nrm[i][0], raw.nrm[i][1], raw.nrm[i][2], raw.col[i][0], raw.col[i][1], raw.col[i][2], raw.col[i][3]]);
  }
  builder.appendIndices(raw.idx);
  const mesh = builder.getMesh();
  builder.updateMesh();
  return mesh;
}

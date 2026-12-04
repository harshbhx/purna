// DiyaMesh: the clay diya built as real geometry (not primitives), so it reads as a lamp from a metre away.
//
// Unit size: the bowl is 1.0 wide; DiyaView scales it to the item's size (5 or 6 cm).
// The bowl is lathe-turned in two halves (left x<0, right x>0) so one half can be dropped by the feel-neglect view:
//   - a shallow bowl with a rounded rim and an oil surface,
//   - a pinched spout on the right (+x) like a classic clay lamp,
//   - a chipped half has a clean notch cut out of the rim, in the same clay as the rest: whole and chipped
//     differ only in shape, never in colour, so finding them takes spatial attention, not colour discrimination.
// Lighting is baked into the vertex colours (a fixed soft light from upper left), so the shape reads in the Preview
// and on the additive display without relying on the scene's lights.

const CLAY = [0.914, 0.639, 0.42]; // clay #E9A36B
const RIM = [1, 0.851, 0.69]; // clayRim #FFD9B0: kept for reference; chips no longer use it (tint stays 0)
const OIL = [0.5, 0.2, 0.05];
const LIGHT = normalize3([-0.35, 0.85, 0.4]);

const SEGMENTS = 14; // per half (was 22: a 4 cm object at 65 cm doesn't need more, and the Preview lagged)
const SPOUT_LEN = 0.26; // how far the spout reaches beyond the rim, in bowl widths
// Wide enough to tell a broken diya from a whole one at a glance from the seat: the live review (3 Dec) couldn't tell
// them apart at 80 degrees, and a clinician had already found 29 too subtle. The gap stays on one side on purpose:
// missing it on the neglected side of the object is what shows object-centred neglect. Shape only, never colour.
const NOTCH_HALF = 1.2; // half angle of the gap, radians (about 69 degrees: close to half the rim is gone)
const NOTCH_FLOOR = 0.16; // the wall is broken down to the oil (0.152), so the gap reads from above and from the front
// The gap turns this far from straight out to the side toward the seat (+z, the user's side of the table), so its open
// bite faces the eyes. 0.35 rad (20 degrees) keeps all of it inside its own half (1.2 + 0.35 < pi/2), so the left/right
// half the feel-neglect view drops and the allocentric measure both stay exact.
const NOTCH_TOWARD_SEAT = 0.35;

/** Profile of the bowl, [radius, height], bottom outside, over the rim, down the inside to the oil floor. */
const BOWL: [number, number][] = [
  [0.0, 0.0],
  [0.16, 0.0],
  [0.3, 0.03],
  [0.41, 0.1],
  [0.47, 0.2],
  [0.495, 0.3],
  [0.5, 0.345],
  [0.485, 0.375],
  [0.455, 0.375],
  [0.44, 0.345],
  [0.415, 0.28],
  [0.37, 0.2],
  [0.3, 0.16],
  [0.15, 0.145],
  [0.0, 0.14],
];

export interface DiyaMeshes {
  halfL: RenderMesh;
  halfR: RenderMesh;
  halfLChip: RenderMesh;
  halfRChip: RenderMesh;
  oil: RenderMesh;
  flame: RenderMesh;
  core: RenderMesh;
  halo: RenderMesh;
  /** A 1 x 1 x 1 box with white vertex colours, for the report card's panel and bars. */
  panel: RenderMesh;
  /** The anchor beam: a box whose colour fades from solid amber at the table to almost clear at the top (a curtain of light). */
  beam: RenderMesh;
}

function normalize3(v: number[]): number[] {
  const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function smooth(t: number): number {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
}

interface Raw {
  pos: number[][];
  tint: number[]; // 0..1: how much of the fresh-break colour this vertex shows
  idx: number[];
}

/** Turn a raw vertex/index set into a RenderMesh with smooth normals and a baked colour from `colorOf`. */
function toMesh(raw: Raw, colorOf: (p: number[], n: number[], tint: number) => number[]): RenderMesh {
  const n = raw.pos.length;
  const normals: number[][] = [];
  for (let i = 0; i < n; i++) normals.push([0, 0, 0]);
  for (let t = 0; t < raw.idx.length; t += 3) {
    const a = raw.pos[raw.idx[t]];
    const b = raw.pos[raw.idx[t + 1]];
    const c = raw.pos[raw.idx[t + 2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let k = 0; k < 3; k++) {
      const m = normals[raw.idx[t + k]];
      m[0] += nx; m[1] += ny; m[2] += nz;
    }
  }
  const builder = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
  ]);
  builder.topology = MeshTopology.Triangles;
  builder.indexType = MeshIndexType.UInt16;
  for (let i = 0; i < n; i++) {
    const nn = normalize3(normals[i]);
    const col = colorOf(raw.pos[i], nn, raw.tint[i]);
    builder.appendVerticesInterleaved([raw.pos[i][0], raw.pos[i][1], raw.pos[i][2], nn[0], nn[1], nn[2], col[0], col[1], col[2], col[3]]);
  }
  builder.appendIndices(raw.idx);
  const mesh = builder.getMesh();
  builder.updateMesh();
  return mesh;
}

/** One half of the bowl: `side` "L" is the half with x < 0, "R" the half with x > 0 (and the spout). */
function bowlHalf(side: "L" | "R", chipped: boolean): RenderMesh {
  const a0 = side === "R" ? -Math.PI / 2 : Math.PI / 2;
  const a1 = a0 + Math.PI;
  const centre = side === "R" ? NOTCH_TOWARD_SEAT : Math.PI - NOTCH_TOWARD_SEAT; // the gap's middle, turned to the seat
  const raw: Raw = { pos: [], tint: [], idx: [] };
  const P = BOWL.length;
  for (let i = 0; i <= SEGMENTS; i++) {
    const th = a0 + ((a1 - a0) * i) / SEGMENTS;
    const c = Math.cos(th), s = Math.sin(th);
    for (let j = 0; j < P; j++) {
      const r = BOWL[j][0];
      let y = BOWL[j][1];
      let x = r * c;
      let z = r * s;
      const tint = 0;
      // Spout: the rim pulls out and pinches on the right.
      if (side === "R") {
        const g = Math.exp(-Math.pow(th / 0.42, 2));
        const w = smooth((y - 0.08) / 0.22);
        x += SPOUT_LEN * g * w * (r / 0.5);
        z *= 1 - 0.45 * g * w;
        y += 0.012 * g * w;
      }
      // Chip: a clean notch cut down to the oil floor. The break keeps the body's clay colour (tint stays 0).
      if (chipped) {
        let d = Math.abs(th - centre);
        if (d > Math.PI) d = Math.abs(d - 2 * Math.PI);
        const f = Math.max(0, Math.min(1, (NOTCH_HALF - d) / 0.1));
        if (f > 0 && y > NOTCH_FLOOR) {
          y = NOTCH_FLOOR + (y - NOTCH_FLOOR) * (1 - f);
        }
      }
      raw.pos.push([x, y, z]);
      raw.tint.push(tint);
    }
  }
  for (let i = 0; i < SEGMENTS; i++) {
    for (let j = 0; j < P - 1; j++) {
      const bl = i * P + j, br = i * P + j + 1, tl = (i + 1) * P + j, tr = (i + 1) * P + j + 1;
      raw.idx.push(bl, br, tr, bl, tr, tl);
    }
  }
  return toMesh(raw, (p, n, tint) => {
    const lam = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    let shade = 0.5 + 0.5 * lam;
    const rr = Math.sqrt(p[0] * p[0] + p[2] * p[2]);
    if (p[1] < 0.2 && rr < 0.42) shade *= 0.82; // the inside of the bowl is a little darker
    if (p[1] > 0.33) shade *= 1.07; // rim catches the light
    const base = [CLAY[0] * shade, CLAY[1] * shade, CLAY[2] * shade];
    const edge = [RIM[0] * (0.88 + 0.12 * shade), RIM[1] * (0.88 + 0.12 * shade), RIM[2] * (0.88 + 0.12 * shade)];
    return [
      Math.min(1, base[0] + (edge[0] - base[0]) * tint),
      Math.min(1, base[1] + (edge[1] - base[1]) * tint),
      Math.min(1, base[2] + (edge[2] - base[2]) * tint),
      1,
    ];
  });
}

/** A flat disc (the oil surface, or the glow halo when `radial` fades the alpha to 0 at the edge). */
function disc(radius: number, y: number, color: number[], centreAlpha: number, edgeAlpha: number): RenderMesh {
  const raw: Raw = { pos: [[0, y, 0]], tint: [0], idx: [] };
  const N = 16; // was 28
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2;
    raw.pos.push([radius * Math.cos(th), y, radius * Math.sin(th)]);
    raw.tint.push(1);
  }
  for (let i = 1; i <= N; i++) raw.idx.push(0, i + 1, i);
  return toMesh(raw, (p, n, tint) => [color[0], color[1], color[2], tint === 0 ? centreAlpha : edgeAlpha]);
}

/** Teardrop flame: lathe with a hot colour gradient from the base to the tip. */
function teardrop(widthScale: number, heightScale: number, colors: number[][]): RenderMesh {
  const prof: [number, number][] = [
    [0.0, 0.0], [0.06, 0.01], [0.1, 0.07], [0.115, 0.16], [0.1, 0.28], [0.07, 0.4], [0.038, 0.5], [0.012, 0.58], [0.0, 0.63],
  ];
  const raw: Raw = { pos: [], tint: [], idx: [] };
  const seg = 9; // was 14: a flame under 2 cm reads the same
  const P = prof.length;
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2;
    for (let j = 0; j < P; j++) {
      raw.pos.push([prof[j][0] * widthScale * Math.cos(th), prof[j][1] * heightScale, prof[j][0] * widthScale * Math.sin(th)]);
      raw.tint.push(j / (P - 1)); // 0 at the base, 1 at the tip
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < P - 1; j++) {
      const bl = i * P + j, br = i * P + j + 1, tl = (i + 1) * P + j, tr = (i + 1) * P + j + 1;
      raw.idx.push(bl, br, tr, bl, tr, tl);
    }
  }
  return toMesh(raw, (p, n, t) => {
    const k = t * (colors.length - 1);
    const lo = Math.floor(k), hi = Math.min(colors.length - 1, lo + 1), f = k - lo;
    return [0, 1, 2].map((q) => colors[lo][q] + (colors[hi][q] - colors[lo][q]) * f).concat([1]);
  });
}

/** Unit box, 24 vertices (4 per face, each with its face normal), white vertex colours. */
function unitBox(colorOf?: (p: number[]) => number[]): RenderMesh {
  const faces: number[][][] = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  const builder = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
  ]);
  builder.topology = MeshTopology.Triangles;
  builder.indexType = MeshIndexType.UInt16;
  const idx: number[] = [];
  faces.forEach((f, i) => {
    const n = f[0], u = f[1], v = f[2];
    const corner = (su: number, sv: number) => [0, 1, 2].map((k) => n[k] * 0.5 + u[k] * 0.5 * su + v[k] * 0.5 * sv);
    [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)].forEach((p) => {
      const col = colorOf ? colorOf(p) : [1, 1, 1, 1];
      builder.appendVerticesInterleaved([p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], col[3]]);
    });
    const b = i * 4;
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2); // wound so the outside faces show (Lens Studio culls back faces)
  });
  builder.appendIndices(idx);
  const mesh = builder.getMesh();
  builder.updateMesh();
  return mesh;
}

/** Build every mesh a diya needs, once. They are shared by all diyas; each diya only scales them. */
export function buildDiyaMeshes(): DiyaMeshes {
  return {
    halfL: bowlHalf("L", false),
    halfR: bowlHalf("R", false),
    halfLChip: bowlHalf("L", true),
    halfRChip: bowlHalf("R", true),
    oil: disc(0.3, 0.152, OIL, 1, 1),
    flame: teardrop(1.0, 1.0, [[1, 0.4, 0.04], [1, 0.62, 0.08], [1, 0.8, 0.25]]),
    core: teardrop(0.55, 0.62, [[1, 0.78, 0.3], [1, 0.93, 0.62], [1, 1, 0.85]]),
    halo: disc(1.0, 0.0, [1, 0.72, 0.22], 0.5, 0),
    panel: unitBox(),
    // Beam: y runs -0.5 (bottom) to 0.5 (top). Amber everywhere, alpha 1 at the bottom falling to 0.12 at the top.
    beam: unitBox((p) => [1, 0.7, 0.28, 1 - 0.88 * (p[1] + 0.5)]),
  };
}

// ---- Simple solid shapes for the demo hand and the seated person (vertex-coloured, lighting baked) ----

function shadeNormal(n: number[]): number {
  return 0.55 + 0.45 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
}

/** A full 360 degree lathe of a [radius, height] profile in one flat colour with baked shading. */
export function coloredLathe(profile: [number, number][], rgba: number[], segments: number = 16): RenderMesh {
  const raw: Raw = { pos: [], tint: [], idx: [] };
  const P = profile.length;
  for (let i = 0; i <= segments; i++) {
    const th = (i / segments) * Math.PI * 2;
    for (let j = 0; j < P; j++) {
      raw.pos.push([profile[j][0] * Math.cos(th), profile[j][1], profile[j][0] * Math.sin(th)]);
      raw.tint.push(0);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < P - 1; j++) {
      const bl = i * P + j, br = i * P + j + 1, tl = (i + 1) * P + j, tr = (i + 1) * P + j + 1;
      raw.idx.push(bl, br, tr, bl, tr, tl);
    }
  }
  return toMesh(raw, (p, n) => {
    const s = shadeNormal(n);
    return [Math.min(1, rgba[0] * s), Math.min(1, rgba[1] * s), Math.min(1, rgba[2] * s), rgba[3]];
  });
}

/** Sphere of diameter 1 centred on the origin. */
export function coloredSphere(rgba: number[]): RenderMesh {
  const prof: [number, number][] = [];
  const N = 10;
  for (let k = 0; k <= N; k++) {
    const phi = -Math.PI / 2 + (Math.PI * k) / N;
    prof.push([Math.max(0, 0.5 * Math.cos(phi)), 0.5 * Math.sin(phi)]);
  }
  return coloredLathe(prof, rgba, 16);
}

/** Rounded capsule of diameter 1 running from y = 0 to y = 1 (finger bone, arm, ray). */
export function coloredCapsule(rgba: number[]): RenderMesh {
  const prof: [number, number][] = [[0, 0], [0.25, 0.03], [0.42, 0.1], [0.5, 0.22], [0.5, 0.78], [0.42, 0.9], [0.25, 0.97], [0, 1]];
  return coloredLathe(prof, rgba, 14);
}

/** Unit box in one colour, a little lighter toward the top. */
export function coloredBox(rgba: number[]): RenderMesh {
  return unitBox((p) => {
    const s = 0.82 + 0.3 * (p[1] + 0.5);
    return [Math.min(1, rgba[0] * s), Math.min(1, rgba[1] * s), Math.min(1, rgba[2] * s), rgba[3]];
  });
}

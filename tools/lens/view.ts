// What somebody sees from their chair, measured in degrees, for laying out the Lens's screens without Lens Studio: does everything
// fit in the glasses' view, and does anything stand on top of something else? It reads the same pretend scene the tests run in.

import { FakeObject, roots } from "./studio";

interface V { x: number; y: number; z: number }
/** A box in the view, in degrees from its middle: right and up are positive. */
export interface Box { x0: number; x1: number; y0: number; y1: number }
export interface Seen { name: string; box: Box; points: [number, number][] }

const DEG = 180 / Math.PI;
/** What a drawing belongs to: the nearest of these above it. */
const PARTS = /^(Title|Line|Name|Passing words|Button .+|Caption|Count [LR]|Face|Corners|Beam|Replay|Mat|Thing \d+)\b/;

/** Everything drawn right now, seen by eyes at `eye` that look `tip` degrees up (or, below zero, down). */
export function seen(tip = -18, eye: V = { x: 0, y: 0, z: 0 }): Seen[] {
  const out: { [name: string]: Seen } = {}, c = Math.cos(tip / DEG), s = Math.sin(tip / DEG);
  const visit = (o: FakeObject, part: string) => {
    if (!o.enabled) return;
    const mine = PARTS.test(o.name) ? o.name : part;
    for (const p of o.parts) {
      if (p.type !== "Component.RenderMeshVisual" || p.enabled === false || !p.mesh?.vertices || !p.mainMaterial) continue;
      const pass = p.mainMaterial.mainPass;
      if (pass.blendMode !== 0 && pass.baseColor.w < 0.05) continue;
      const v = p.mesh.vertices, tr = o.getTransform() as any, all = (out[mine] ??= { name: mine, box: { x0: 99, x1: -99, y0: 99, y1: -99 }, points: [] });
      for (let i = 0; i < v.length; i += p.mesh.stride) {
        if (v[i + 9] < 0.3) continue; // the soft edge of a glow
        const w = tr.toWorld({ x: v[i], y: v[i + 1], z: v[i + 2] }), x = w.x - eye.x, y = w.y - eye.y, z = w.z - eye.z, ahead = -(z * c - y * s), up = y * c + z * s;
        if (ahead < 1) continue;
        const a = Math.atan2(x, ahead) * DEG, b = Math.atan2(up, ahead) * DEG, k = all.box;
        all.points.push([a, b]);
        k.x0 = Math.min(k.x0, a); k.x1 = Math.max(k.x1, a); k.y0 = Math.min(k.y0, b); k.y1 = Math.max(k.y1, b);
      }
    }
    for (const child of o.children) visit(child, mine);
  };
  for (const r of roots.slice()) visit(r, r.name);
  return Object.values(out).filter((g) => g.points.length > 0);
}

export function around(parts: Seen[]): Box {
  return parts.reduce((b, p) => ({ x0: Math.min(b.x0, p.box.x0), x1: Math.max(b.x1, p.box.x1), y0: Math.min(b.y0, p.box.y0), y1: Math.max(b.y1, p.box.y1) }), { x0: 99, x1: -99, y0: 99, y1: -99 });
}
/** The same, with the head tipped so that what's drawn sits in the middle of the view. `of` picks the parts that matter. */
export function framed(of: (name: string) => boolean = () => true, eye?: V): { tip: number; parts: Seen[]; box: Box } {
  let tip = -18, parts = seen(tip, eye).filter((p) => of(p.name));
  for (let k = 0; k < 4 && parts.length; k++) {
    const b = around(parts);
    tip += (b.y0 + b.y1) / 2;
    parts = seen(tip, eye).filter((p) => of(p.name));
  }
  return { tip, parts, box: around(parts) };
}
/** The clear space between two things in degrees, or below zero when one stands on the other. Words and buttons count as boxes. */
export function gap(a: Seen, b: Seen): number {
  const off = (x: number, y: number, k: Box) => { const dx = Math.max(k.x0 - x, x - k.x1), dy = Math.max(k.y0 - y, y - k.y1); return dx > 0 && dy > 0 ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy); };
  const boxy = (p: Seen) => !/^(Face|Thing|Mat)/.test(p.name);
  if (boxy(a) && boxy(b)) { const dx = Math.max(a.box.x0 - b.box.x1, b.box.x0 - a.box.x1), dy = Math.max(a.box.y0 - b.box.y1, b.box.y0 - a.box.y1); return dx > 0 && dy > 0 ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy); }
  const [shape, box] = boxy(b) ? [a, b.box] : [b, a.box];
  return shape.points.reduce((m, [x, y]) => Math.min(m, off(x, y, box)), 99);
}

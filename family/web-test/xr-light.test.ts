// The light on a headset's table is kept and only added to, and each thing is lit by the few flames that matter to it (xr/table.ts,
// xr/shaders.ts). Both have to come to what working out every lamp at every point would: here the real shaders run without a
// graphics chip (scripts/cost/glsl.ts), and the two are laid side by side.
import { Group, Vector3, type InstancedBufferAttribute, type InstancedBufferGeometry, type Mesh, type RawShaderMaterial, type Scene } from "three";
import { describe, expect, it } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Side } from "../../Assets/Scripts/Core/PurnaTypes";
import { moodFor } from "@/components/purna/xr/stage";
import { Table, thing, type Thing } from "@/components/purna/xr/table";
import { shader, type Value } from "../scripts/cost/glsl";

type Look = (u: number, v: number) => number[];
/** A renderer that paints nothing until somebody looks at a point. */
function table(own: boolean) {
  const seen = new Map<unknown, Look>();
  let into: { texture: unknown; width: number; height: number } | null = null, painted = 0;
  const plain = (v: any): Value => (v?.isTexture ? ((look?: Look) => ([x, y]: number[]) => look?.(x, y) ?? [0, 0, 0, 0])(seen.get(v)) : typeof v !== "object" || v === null ? v ?? (() => [0, 0, 0, 0]) : Array.isArray(v) ? v.map(plain) : v.elements ? [...v.elements] : v.toArray()) as Value;
  const renderer = {
    xr: { enabled: true, getCamera: () => ({ cameras: [] }) }, compile() {}, initTexture() {}, getRenderTarget: () => into, setRenderTarget: (t: typeof into) => { into = t; },
    render(s: Scene) {
      const { material: m } = s.children[0] as Mesh<never, RawShaderMaterial>, run = shader(m.fragmentShader).run, given = Object.fromEntries(Object.entries(m.uniforms).map(([k, u]) => [k, plain(u.value)])), { width: w, height: h, texture } = into!, had = new Map<number, number[]>();
      painted++;
      // The nearest point of the small picture: enough for comparing one with another.
      seen.set(texture, (x, y) => { const i = Math.min(w - 1, Math.max(0, Math.floor(x * w))), j = Math.min(h - 1, Math.max(0, Math.floor(y * h))), k = j * w + i; let v = had.get(k); if (!v) had.set(k, (v = run({ ...given, vUv: [(i + 0.5) / w, (j + 0.5) / h] })!.o as number[])); return v; });
    },
  };
  const t = new Table(renderer as never, own, true), group = new Group().add(t.group), u = (t as unknown as { u: Record<string, { value: unknown }> }).u;
  group.updateMatrixWorld(true);
  let now = 0;
  return { t, u, count: () => painted, light: (x: number, z: number) => seen.get(u.uMap.value)!((x + 56) / 112, (z + 40) / 80), pass(n = 1) { for (let i = 0; i < n; i++) t.update((now += 1 / 72), 1 / 72, new Vector3(0, 0.3, 0.65)); } };
}
const round = (preset: "easy" | "dense"): Thing[] => new PurnaEngine({ seed: 7, preset, drift: false, far: false, side: "L" }).items("near").map((it) => ({ ...thing("lamps", it.kind === "whole" ? null : (it.chip as Side), it.x, it.u, it.sizeCm), among: true }));
const spots = Array.from({ length: 160 }, (_, i) => [((i * 37.7) % 104) - 52, ((i * 23.3) % 72) - 36]);

describe("the light on the table", () => {
  it("comes to the same whether lamps were lit one by one or all at once, and only what changes is worked out", () => {
    const slow = table(false), fast = table(false), things = round("easy"), others = round("easy").map((q) => ({ ...q, lit: q.gap ? 0 : 1 }));
    slow.t.stand("round", things);
    slow.pass(2);
    for (const q of things) if (!q.gap) for (const level of [0.3, 0.8, 1.2, 1.05, 1]) { q.lit = level; slow.pass(2); }
    slow.pass(2);
    fast.t.stand("round", others);
    fast.pass(3);
    for (const [x, z] of spots) { const a = slow.light(x, z), b = fast.light(x, z); for (let k = 0; k < 3; k++) expect(a[k], `at ${x}, ${z}`).toBeCloseTo(b[k], 4); }
    const before = slow.count();
    slow.pass(10);
    expect(slow.count() - before).toBe(10);                                                 // the shine alone, for eyes that move; the light stays as it is
  });
  it("fades with its lamps as they sink away, and is gone with them", () => {
    const s = table(true), things = round("easy").map((q) => ({ ...q, lit: q.gap ? 0 : 1 })), lamp = things.find((q) => !q.gap)!;
    s.t.stand("round", things);
    s.pass(3);
    const full = s.light(lamp.x + 6, lamp.z)[0];
    for (const lift of [-0.5, -1]) { for (const q of things) q.lift = lift; s.pass(); }
    expect(s.light(lamp.x + 6, lamp.z)[0]).toBeCloseTo(full / 2, 2);
    for (const q of things) q.lift = -7;
    s.pass(2);
    expect(s.light(lamp.x + 6, lamp.z)[0]).toBeLessThan(1e-3);
    expect(s.light(lamp.x, lamp.z)[1]).toBeCloseTo(1, 5);                                    // and nothing is left dark where it stood
  });
});

describe("the light on a thing", () => {
  it("is what every lamp together would give it, though only a few are worked out one by one", () => {
    const s = table(false), things = round("dense").map((q) => ({ ...q, lit: q.gap ? 0 : 1 }));
    s.t.stand("round", things);
    s.t.dress(moodFor("lamps", { own: false, adds: false }, false));
    s.pass(3);
    const lamps = (s.u.uLamp.value as { x: number; y: number; z: number; w: number }[]).slice(0, s.u.uN.value as number);
    expect(lamps).toHaveLength(20);
    let worst = 0, sum = 0, n = 0;
    s.t.group.traverse((o) => {
      const g = (o as Mesh<InstancedBufferGeometry>).geometry as InstancedBufferGeometry | undefined, of = (k: string) => (g?.getAttribute(k) as InstancedBufferAttribute | undefined)?.array, near = of("iNear"), rest = of("iRest"), place = of("iPlace");
      if (!g || !near || !rest || !place || !o.visible) return;
      for (let i = 0; i < g.instanceCount; i++) for (let a = 0; a < 6.28; a += 0.7) for (const up of [0, 0.7]) {
        const [x, z, size, above] = [0, 1, 2, 3].map((k) => place[i * 4 + k]), flat = Math.sqrt(1 - up * up), N = [Math.cos(a) * flat, up, Math.sin(a) * flat], P = [x + N[0] * size * 0.45, size * 0.2, z + N[2] * size * 0.45];
        const from = (j: number) => { const l = lamps[j], d = [l.x - P[0], 0.52 * l.w - P[1], l.y - P[2]], dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return Math.hypot(l.x - x, l.y - z) < 0.7 ? 0 : (l.z * Math.max(0, d[0] * N[0] + d[1] * N[1] + d[2] * N[2])) / Math.sqrt(dd) / dd; };
        const every = lamps.reduce((q, _, j) => q + from(j), 0), few = [0, 1, 2].reduce((q, k) => q + (near[i * 4 + k] < 0 ? 0 : from(near[i * 4 + k])), 0), [x1, z1, x2, z2] = [0, 1, 2, 3].map((k) => rest[i * 4 + k]);
        const all = few + Math.max(0, x1 * N[0] + z1 * N[2] + x2 * N[0] ** 2 + z2 * N[2] ** 2 + near[i * 4 + 3] * N[0] * N[2] + above * N[1]);
        worst = Math.max(worst, Math.abs(all - every)); sum += Math.abs(all - every); n++;
      }
    });
    // Beside about 1.5 from the room and the nearest lamps. In the picture it's 1 step of 255 on average, and 6 at the 99th hundredth.
    expect(n).toBeGreaterThan(500);
    expect(sum / n).toBeLessThan(0.06);
    expect(worst).toBeLessThan(0.3);
  });
});

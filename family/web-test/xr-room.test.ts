// The evening room (components/purna/xr/room.ts): the sketch the headset paints for itself, and the rendered one that takes over
// when it has arrived. A picture that's cut wrongly, or a cast with a hole in it, would only show inside a headset.
import { readFileSync } from "node:fs";
import { Scene, Vector3, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WALLS } from "@/components/purna/xr/evening";
import { ROOM } from "@/components/purna/xr/models";
import { readCast, Room } from "@/components/purna/xr/room";

const file = (end: string) => readFileSync(`web/public${ROOM}.${end}`);
const bytes = () => { const b = file("bin"); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

describe("the cast the picture hangs on", () => {
  const cast = readCast(bytes()), at = cast.shape.getAttribute("position"), index = cast.shape.getIndex()!;
  const point = (i: number) => new Vector3().fromBufferAttribute(at, i);
  it("is the size of the room, with the eyes inside it", () => {
    cast.shape.computeBoundingBox();
    const { min, max } = cast.shape.boundingBox!;
    expect(min.x).toBeGreaterThan(-WALLS.x - 0.1); expect(max.x).toBeLessThan(WALLS.x + 0.1);
    expect(min.y).toBeGreaterThan(WALLS.floor - 0.05); expect(min.y).toBeLessThan(WALLS.floor + 0.05);
    expect(max.y).toBeLessThan(WALLS.top + 0.1);
    expect(min.z).toBeLessThan(-WALLS.ahead + 0.1);                       // ahead is -z
    for (let i = 0; i < at.count; i++) expect(point(i).length(), "nothing stands nearer than the floor under the chair").toBeGreaterThan(0.95);
  });
  it("has no hole: every edge belongs to two triangles", () => {
    const edges = new Map<string, number>();
    for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) { const [a, b] = [index.getX(i + k), index.getX(i + ((k + 1) % 3))].sort((p, q) => p - q); edges.set(`${a} ${b}`, (edges.get(`${a} ${b}`) ?? 0) + 1); }
    expect([...edges.values()].filter((n) => n !== 2)).toHaveLength(0);
    expect(index.count / 3, "triangles, drawn for each eye").toBeLessThan(6000);
  });
  it("says how the picture is to be read: the way ahead squeezed as much as the headset's own sketch, and the garden's reach", () => {
    expect(cast.ahead).toBe(0.75);
    expect(cast.out.x).toBeCloseTo(0.64, 2); expect(cast.out.y).toBeCloseTo(-0.3, 2); expect(cast.out.z).toBeCloseTo(0.66, 2);
  });
  it("is light enough for a slow line", () => {
    for (const end of ["avif", "webp"]) expect(file(end).byteLength / 1000, `${end}, kB`).toBeLessThan(300);
    expect(file("bin").byteLength / 1000).toBeLessThan(60);
  });
});

describe("the room", () => {
  const sides: number[] = [], shut = vi.fn();
  let target: unknown = null;
  const renderer = { xr: { enabled: true }, autoClear: true, getRenderTarget: () => target, setRenderTarget: (t: unknown, side?: number) => { target = t; if (t) sides.push(side!); }, render: vi.fn(), initTexture: vi.fn() };
  const room = () => { const scene = new Scene(), r = new Room(scene, renderer as unknown as WebGLRenderer, "/models/room"), mesh = scene.children[0] as unknown as { visible: boolean; geometry: { getAttribute: (n: string) => { count: number } }; material: { uniforms: Record<string, { value: number | null }> } }; return { r, mesh, u: mesh.material.uniforms }; };
  /** Lets what was fetched arrive. */
  const wait = async () => { for (let i = 0; i < 60; i++) await Promise.resolve(); await new Promise((d) => setTimeout(d)); };
  let avif = true, there = true;
  beforeEach(() => {
    sides.length = 0; avif = there = true; target = null; renderer.render.mockClear(); shut.mockClear();
    vi.stubGlobal("fetch", async (url: string) => ({ ok: there, status: there ? 200 : 404, arrayBuffer: async () => bytes(), blob: async () => url }));
    vi.stubGlobal("createImageBitmap", async (from: unknown, _x?: unknown, y?: unknown, width?: unknown, height?: unknown) => {
      if (typeof from === "string" && from.endsWith(".avif") && !avif) throw new Error("this browser can't read it");
      return { from, y, width: width ?? 1280, height: height ?? 8640, close: shut };
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("paints one side of the sketch for each picture shown, and comes up out of the dark when the sixth is there", () => {
    there = false;
    const { r, mesh, u } = room();
    for (let i = 0; i < 5; i++) { r.update(0.01); expect(mesh.visible).toBe(false); }
    r.update(0.01);
    expect(sides).toEqual([0, 1, 2, 3, 4, 5]);
    expect(mesh.visible).toBe(true);
    expect(u.uSeen.value).toBeLessThan(0.01);
    r.update(3);
    expect(u.uSeen.value).toBe(1);
    expect(renderer.xr.enabled, "the headset gets its own pictures again").toBe(true);
    r.dispose();
  });
  it("keeps the sketch when the picture can't be had", async () => {
    there = false;
    const { r, u } = room(), was = renderer.render.mock.calls.length;
    await wait();
    for (let i = 0; i < 60; i++) r.update(0.2);
    expect(renderer.render.mock.calls.length - was).toBe(6);
    expect([u.uReal.value, u.uSketch.value !== null]).toEqual([0, true]);
    r.dispose();
  });
  it.each([["AVIF", true], ["WebP, where AVIF can't be read", false]])("lays the picture a strip at a time, then lets it take over slowly, from %s", async (_, reads) => {
    avif = reads;
    const { r, mesh, u } = room();
    await wait();
    for (let i = 0; i < 6; i++) r.update(0.01);
    const corners = mesh.geometry.getAttribute("position").count;
    for (let i = 0; i < 24; i++) { r.update(0.01); expect(sides).toHaveLength(7 + i); }
    expect(sides.slice(6)).toEqual([0, 1, 2, 3, 4, 5].flatMap((s) => [s, s, s, s]));
    expect(mesh.geometry.getAttribute("position").count, "still the plain box while strips are missing").toBe(corners);
    r.update(0.01);
    expect(mesh.geometry.getAttribute("position").count, "and then the cast").toBeGreaterThan(1000);
    expect(u.uReal.value).toBeLessThan(0.01);
    r.update(1.6);
    expect(u.uReal.value).toBeGreaterThan(0.4); expect(u.uReal.value).toBeLessThan(0.6);
    expect(u.uSketch.value, "both are there while one fades into the other").not.toBeNull();
    r.update(2);
    expect([u.uReal.value, u.uSketch.value]).toEqual([1, null]);
    expect(shut, "every strip is let go of, and the whole they were cut from").toHaveBeenCalledTimes(25);
    r.dispose();
  });
  it("does nothing more once the headset is off, though the picture arrives after that", async () => {
    const { r } = room();
    r.dispose();
    await wait();
    expect(renderer.render).not.toHaveBeenCalled();
  });
});

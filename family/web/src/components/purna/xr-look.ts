// What a headset draws on the table: the lamps, flames and light of /play (components/purna/table), standing in the
// person's own room or in a quiet evening one. three.js gives each eye its view; the shaders are the game's.
import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Group, GLSL3, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  InterleavedBuffer, InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MirroredRepeatWrapping,
  NoColorSpace, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Scene, Vector3, Vector4, WebGLRenderTarget,
  type Camera, type IUniform, type Material, type ShaderMaterialParameters, type WebGLRenderer,
} from "three";
import type { Item, Side, Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { catching, hintLight, rocking, type Cue } from "./table/motion";
import { MAX_ITEMS, MAX_LIT } from "./table/shaders";
import { XR_BOARDS, XR_FLAMES, XR_GLOW, XR_MAP, XR_MESH, XR_OWN, XR_ROOM, XR_WOOD } from "./table/shaders-xr";
import { shape } from "./table/shapes";

/** Lamplight one flame gives, and the boards' reach (cm: x from, z from, width, depth): as on /play (table/scene.ts). */
const POWER = 62, BOARDS = [-72, -40, 144, 108];
/** The table in the evening room (cm from its middle; +z is toward the person), and the room round it. */
const TOP = { x: 72, back: -40, front: 41 }, ROOM = { x: 190, floor: -75, ceiling: 175, back: -150, front: 230 };

export interface LookState {
  t: number;
  /** Where the head is, in the headset's space: flames turn to face it. */
  head: Vector3;
  /** When each lit item was lit (seconds), by id. */
  litAt: ReadonlyMap<number, number>;
  rocked: { id: number; at: number } | null;
  cue: Cue; cueAt: number; beam: number;
  /** The item being pointed at. */
  over: number | null;
}
export interface Look {
  /** In centimetres, with its origin on the table's surface, at the middle. */
  group: Group;
  /** The lamps, apart from the table, so nobody can search them before the round starts. */
  things: Group;
  update: (s: LookState) => void;
  dispose: () => void;
}

export function makeLook(renderer: WebGLRenderer, items: Item[], o: { theme: Theme; side: Side; large: boolean; own: boolean; calm: boolean }): Look {
  const lamps = o.theme === "lamps", group = new Group(), things = new Group(), bin: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T): T => { bin.push(x); return x; };
  group.add(things);
  things.visible = false;

  const map = keep(new WebGLRenderTarget(224, 160, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }));
  const u: Record<string, IUniform> = {
    uVP: { value: new Matrix4() }, uEye: { value: new Vector3() }, uRight: { value: new Vector3(1, 0, 0) }, uUp: { value: new Vector3(0, 1, 0) },
    uN: { value: 0 }, uLamp: { value: Array.from({ length: MAX_LIT }, () => new Vector4()) },
    uM: { value: 0 }, uItem: { value: Array.from({ length: MAX_ITEMS }, (_, i) => (items[i] ? new Vector4(items[i].x, items[i].u, items[i].sizeCm, 1) : new Vector4())) },
    uMap: { value: map.texture }, uWood: { value: null }, uArea: { value: new Vector4(...BOARDS) }, uField: { value: new Vector3(35, 22.5, lamps ? 0.34 : 0) },
    // Lamps are for the evening. In the person's own room there's more light about, so the clay is lit as if it stood there.
    uMoon: { value: lamps ? (o.own ? 0.075 : 0.16) : 0.02 }, uDay: { value: o.own ? (lamps ? 0.22 : 0.42) : lamps ? 0 : 0.34 }, uGlow: { value: 0 }, uBeam: { value: new Vector3() },
    uClear: { value: lamps ? (o.large ? 0.85 : 0.42) : 0 }, uCut: { value: 0 }, uT: { value: 0 }, uAbove: { value: 0 }, uKind: { value: lamps ? 0 : 1 },
  };
  const paint = ([vertexShader, fragmentShader]: string[], more: ShaderMaterialParameters = {}, own: Record<string, IUniform> = {}) =>
    keep(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...u, ...own }, ...more }));
  const clear: ShaderMaterialParameters = { transparent: true, premultipliedAlpha: true, depthWrite: false };

  // Each eye sees the shine on the wood and the clay from where it is, which is what gives them depth.
  const toTable = new Matrix4();
  function forEye(_r: unknown, _s: unknown, camera: Camera, _g: unknown, material: Material) {
    (u.uVP.value as Matrix4).multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld);
    (u.uEye.value as Vector3).setFromMatrixPosition(camera.matrixWorld).applyMatrix4(toTable);
    (material as RawShaderMaterial).uniformsNeedUpdate = true;
  }
  /** Its points are already in the table's centimetres, so it's never moved, and never left out by three.js's own guess. */
  function add(to: Group, geometry: BufferGeometry, material: Material, order = 0) {
    const m = new Mesh(keep(geometry), material);
    m.frustumCulled = false;
    m.renderOrder = order;
    m.onBeforeRender = forEye as typeof m.onBeforeRender;
    to.add(m);
  }

  // 1. The surface.
  const flat = (w: number, d: number, x = 0, z = 0) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.02, z);
  if (o.own) add(group, flat(112, 80), paint(XR_OWN, clear));
  else {
    const boards = keep(new WebGLRenderTarget(2048, 1536, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: MirroredRepeatWrapping, wrapT: MirroredRepeatWrapping, anisotropy: 8, depthBuffer: false }));
    pass(paint(XR_BOARDS), boards);
    u.uWood.value = boards.texture;
    add(group, flat(TOP.x * 2, TOP.front - TOP.back, 0, (TOP.front + TOP.back) / 2), paint(XR_WOOD));
    const room = paint(XR_ROOM, { side: BackSide }, { uKind: { value: 0 }, uMoon: { value: lamps ? 0.6 : 0.02 } }), timber = paint(XR_ROOM, {}, { uKind: { value: 1 } });
    add(group, new BoxGeometry(ROOM.x * 2, ROOM.ceiling - ROOM.floor, ROOM.front - ROOM.back).translate(0, (ROOM.ceiling + ROOM.floor) / 2, (ROOM.front + ROOM.back) / 2), room);
    add(group, new BoxGeometry(TOP.x * 2, 3.4, TOP.front - TOP.back).translate(0, -1.72, (TOP.front + TOP.back) / 2), timber);
    for (const x of [-TOP.x + 6, TOP.x - 6]) for (const z of [TOP.back + 6, TOP.front - 6]) add(group, new BoxGeometry(5, -ROOM.floor - 3, 5).translate(x, (ROOM.floor - 3) / 2, z), timber);
  }

  // 2. What stands on it: one draw for the whole ones, one for each side a piece can be missing from.
  const sets: { rows: number[]; state: InstancedBufferAttribute }[] = [];
  function standing(g: InstancedBufferGeometry, rows: number[]) {
    const place = new InstancedBufferAttribute(new Float32Array(rows.flatMap((i) => [items[i].x, items[i].u, items[i].sizeCm, 0])), 4), state = new InstancedBufferAttribute(new Float32Array(rows.length * 4), 4);
    g.setAttribute("iPlace", place);
    g.setAttribute("iState", state);
    g.instanceCount = rows.length;
    sets.push({ rows, state });
    return g;
  }
  const clay = paint(XR_MESH);
  for (const gap of [null, "L", "R"] as (Side | null)[]) {
    const rows = items.map((_, i) => i).filter((i) => (items[i].kind === "whole" ? null : items[i].chip) === gap);
    if (!rows.length) continue;
    const s = shape(o.theme, gap), g = new InstancedBufferGeometry(), v = new InterleavedBuffer(s.data, 8);
    g.setAttribute("aPos", new InterleavedBufferAttribute(v, 3, 0));
    g.setAttribute("aNor", new InterleavedBufferAttribute(v, 3, 3));
    g.setAttribute("aMat", new InterleavedBufferAttribute(v, 2, 6));
    g.setIndex(new BufferAttribute(s.index, 1));
    add(things, standing(g, rows), clay, 1);
  }
  // 3. Flames and their glow (steam over cups; apples have neither), the far ones first.
  if (lamps || o.theme === "cups") {
    const rows = items.map((_, i) => i).sort((a, b) => items[a].u - items[b].u), card = () => {
      const g = new InstancedBufferGeometry();
      g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
      g.setIndex([0, 1, 2, 2, 1, 3]);
      return standing(g, rows);
    };
    add(things, card(), paint(XR_FLAMES, clear), 2);
    if (lamps) add(things, card(), paint(XR_GLOW, { ...clear, depthTest: false }), 3);
  }

  // Lamplight on the table from above, worked out again only when something changes.
  const light = paint(XR_MAP);
  let drawn = "";
  function pass(material: RawShaderMaterial, into: WebGLRenderTarget) {
    const g = new BufferGeometry();
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    material.depthTest = material.depthWrite = false;
    const quad = new Mesh(g, material), scene = new Scene(), was = renderer.getRenderTarget(), xr = renderer.xr.enabled;
    quad.frustumCulled = false;
    scene.add(quad);
    renderer.xr.enabled = false;
    renderer.setRenderTarget(into);
    renderer.render(scene, new OrthographicCamera());
    renderer.setRenderTarget(was);
    renderer.xr.enabled = xr;
    g.dispose();
  }

  const at = new Vector3(), look = new Vector3(), UP = new Vector3(0, 1, 0);
  return {
    group, things,
    update(s) {
      group.updateWorldMatrix(true, false);
      toTable.copy(group.matrixWorld).invert();
      at.copy(s.head).applyMatrix4(toTable);
      look.copy(at).negate().normalize();
      const right = u.uRight.value as Vector3;
      if (Math.hypot(look.x, look.z) > 0.05) right.crossVectors(look, UP).normalize();
      (u.uUp.value as Vector3).crossVectors(right, look);

      const lit = items.map((it) => { const from = s.litAt.get(it.id); return from === undefined ? 0 : o.calm ? 1 : catching(s.t - from + 0.02); });
      let n = 0, total = 0;
      if (lamps) items.forEach((it, i) => {
        if (lit[i] <= 0.01 || n >= MAX_LIT) return;
        // A slow, shallow breath, nowhere near three changes a second.
        const p = POWER * lit[i] * (o.calm ? 1 : 1 + 0.03 * Math.sin(s.t * 1.3 + i * 2.4));
        (u.uLamp.value as Vector4[])[n++].set(it.x, it.u, p, it.sizeCm);
        total += p;
      });
      u.uN.value = n;
      u.uGlow.value = 0.62 + Math.min(1.3, (total / POWER) * 0.15);
      u.uT.value = o.calm ? 1.7 : s.t;
      const { beam, reach } = hintLight(s.cue, s.t - s.cueAt, s.beam, o.calm);
      (u.uBeam.value as Vector3).set(beam, reach, o.side === "R" ? -1 : 1);
      const lean = s.rocked && !o.calm ? rocking(s.t - s.rocked.at) : 0;
      for (const { rows, state } of sets) {
        rows.forEach((i, k) => state.setXYZW(k, lit[i], 1, items[i].id === s.rocked?.id ? lean : 0, items[i].id === s.over ? 1 : 0));
        state.needsUpdate = true;
      }
      // Before the round there's nothing on the table, not even a shadow.
      u.uM.value = things.visible ? Math.min(MAX_ITEMS, items.length) : 0;
      const key = `${u.uM.value}:${lit.map((x) => Math.round(x * 40)).join()}`;
      if (key !== drawn) { drawn = key; pass(light, map); }
    },
    dispose() { for (const x of bin) x.dispose(); },
  };
}

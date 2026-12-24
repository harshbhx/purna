// Draws the table you play on: any layout, any lamp lit, from wherever you've turned to. One canvas, WebGL2, no library.
// The steps each frame: lamplight on the table from above (only when something changed), the soft shine at half size,
// the room, what stands on the table, flames, then the glow and tone curve shared with the home page (lib/gl.ts).
import type { Item, Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { Gl, Glow, VS, type Target } from "@/lib/gl";
import { camera, project, type Camera } from "./camera";
import { FLAMES, FLAME_VS, LIGHT_MAP, MAP, MAX_ITEMS, MAX_LIT, MESH, MESH_VS, ROOM, SHEEN, WINDOW, WOOD } from "./shaders";
import { LAMP_WICK, outlineOf, shape } from "./shapes";

export interface TableFrame {
  /** Where you're looking along the table (cm, left negative), and how far the view has risen for the replay (0..1). */
  cx: number; above: number;
  /** How far the eyes have moved with the head (cm to the right, and up). */
  lean?: readonly [number, number];
  /** How lit each item is, by its place in the list: 0 dark, 1 lit, a little over 1 while it catches. */
  lit: ArrayLike<number>;
  /** How much of each item is noticed (feel neglect), 0..1; and how far it's rocking (radians). */
  seen?: ArrayLike<number>; rock?: ArrayLike<number>;
  /** The hint: how strong the light from the end of the table is, and how far along it has reached (cm from the middle). */
  beam: number; reach: number;
  /** The ring round a picked item: its place in the list, its strength, and how far a hold has got (-1: a whole ring). */
  ring?: { at: number; strength: number; turn: number } | null;
  /** The item under the pointer. */
  over?: number;
  /** Brightness of the whole picture (0..1), for a paused table. */
  dim?: number;
  t: number;
}

/** Lamplight one flame gives, and the wood texture's reach (cm: x from, z from, width, depth). */
const POWER = 62, WOOD_AREA = [-72, -40, 144, 108];
/** `inst`: where each of them stands and what state it's in, in a buffer of its own (perItem). */
interface Mesh { vao: WebGLVertexArrayObject; inst: WebGLBuffer; count: number; rows: number[] }

export class TableScene {
  private g: Gl;
  private glow: Glow;
  private scene!: Target; private sheen!: Target; private map: Target;
  private smooth: { fb: WebGLFramebuffer; colour: WebGLRenderbuffer; depth: WebGLRenderbuffer } | null = null;
  private wood: WebGLTexture;
  private meshes: Mesh[] = [];
  private flames: { vao: WebGLVertexArrayObject; inst: WebGLBuffer };
  private items: Item[] = [];
  private theme: Theme = "lamps";
  /** How wide a whole one is, from the table up: what a finger can land on. */
  private outline: [r: number, y: number][] = [];
  private mapKey = "";
  private samples = 0;
  cam: Camera;

  constructor(readonly canvas: HTMLCanvasElement, public opts: { large?: boolean; side?: Side; cut?: boolean } = {}, keep = false) {
    const g = (this.g = new Gl(canvas, { preserveDrawingBuffer: keep })), gl = g.gl;
    g.add("map", VS, LIGHT_MAP);
    g.add("sheen", VS, SHEEN);
    g.add("room", VS, ROOM);
    g.add("window", VS, WINDOW);
    g.add("mesh", MESH_VS, MESH, ["aPos", "aNor", "aMat", "iPlace", "iState"]);
    g.add("flames", FLAME_VS, FLAMES, ["p", "", "", "iPlace", "iState"]);
    this.map = g.target(224, 160);
    this.wood = this.drawWood();
    const flames = gl.createVertexArray()!;
    gl.bindVertexArray(flames);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.flames = { vao: flames, inst: this.perItem() };
    const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array | null;
    this.samples = s && s.length ? Math.min(4, s[0]) : 0;
    this.glow = new Glow(g);
    this.resize();
    this.cam = camera(1, 0);
  }

  /** Follows the canvas's size. */
  resize() {
    const { g } = this, gl = g.gl, w = this.canvas.width, h = this.canvas.height;
    if (this.scene) { g.free(this.scene); g.free(this.sheen); }
    if (this.smooth) { gl.deleteFramebuffer(this.smooth.fb); gl.deleteRenderbuffer(this.smooth.colour); gl.deleteRenderbuffer(this.smooth.depth); }
    this.scene = g.target(w, h);
    this.sheen = g.target(Math.max(2, w >> 1), Math.max(2, h >> 1));
    const colour = gl.createRenderbuffer()!, depth = gl.createRenderbuffer()!, fb = gl.createFramebuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, colour);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.RGBA16F, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    this.smooth = { fb, colour, depth };
    this.glow.resize();
  }

  /** What stands on the table. */
  place(items: Item[], theme: Theme) {
    if (items === this.items && theme === this.theme && this.meshes.length) return;
    if (theme !== this.theme || !this.meshes.length) {
      const gl = this.g.gl;
      for (const m of this.meshes) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.inst); }
      this.meshes = [null, "L" as Side, "R" as Side].map((gap) => this.upload(theme, gap));
      this.outline = outlineOf(shape(theme, null));
    }
    this.items = items;
    this.theme = theme;
    this.mapKey = "";
    this.meshes.forEach((m, k) => { m.rows = items.map((_, i) => i).filter((i) => (items[i].kind === "whole" ? 0 : items[i].chip === "L" ? 1 : 2) === k); });
  }

  private upload(theme: Theme, gap: Side | null): Mesh {
    const gl = this.g.gl, s = shape(theme, gap), vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, s.data, gl.STATIC_DRAW);
    for (const [at, size, from] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, from); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.index, gl.STATIC_DRAW);
    return { vao, inst: this.perItem(), count: s.index.length, rows: [] };
  }
  /** Attributes 3 and 4 step once per object: where it stands, and what state it's in. Each mesh has a buffer of its own for them, and it
   *  never changes its size. One for all of them did, before each mesh, and Chrome 115 went on with the size before: when that was smaller,
   *  whole lamps weren't drawn. Their shadow lay on the wood, and the round said they'd been missed. */
  private perItem(): WebGLBuffer {
    const gl = this.g.gl, inst = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_ITEMS * 32, gl.DYNAMIC_DRAW);
    for (const [at, from] of [[3, 0], [4, 16]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, from); gl.vertexAttribDivisor(at, 1); }
    return inst;
  }

  private drawWood(): WebGLTexture {
    const { g } = this, gl = g.gl, tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    const w = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number), h = w * 0.75;
    g.add("wood", VS, WOOD);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(w)) + 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const u = g.use("wood");
    gl.uniform4fv(u("uArea"), WOOD_AREA);
    g.quad({ fb, tex, w, h });
    gl.deleteFramebuffer(fb);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  }

  draw(f: TableFrame) {
    const { g, items } = this, gl = g.gl, lamps = this.theme === "lamps", day = lamps ? 0 : 0.34;
    const cam = (this.cam = camera(this.canvas.width / this.canvas.height, f.cx, f.above, f.lean));
    const seen = (i: number) => (f.seen ? f.seen[i] : 1);
    // The flames that give light, breathing a little: slow and shallow, nowhere near three changes a second.
    const lit: number[] = [], place: number[] = [];
    let total = 0;
    items.forEach((it, i) => {
      place.push(it.x, it.u, it.sizeCm, seen(i));
      const a = f.lit[i];
      if (!lamps || a <= 0.01 || lit.length >= MAX_LIT * 4) return;
      const p = POWER * a * seen(i) * (1 + 0.03 * Math.sin(f.t * 1.3 + i * 2.4));
      total += p;
      lit.push(it.x, it.u, p, it.sizeCm);
    });
    const n = lit.length / 4, glowing = 0.62 + Math.min(1.3, (total / POWER) * 0.15);
    while (lit.length < MAX_LIT * 4) lit.push(0);
    const m = Math.min(MAX_ITEMS, items.length);
    while (place.length < MAX_ITEMS * 4) place.push(0);
    const lights = (u: (n: string) => WebGLUniformLocation | null) => { gl.uniform1i(u("uN"), n); gl.uniform4fv(u("uLamp[0]"), lit); };
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);

    // 1. Lamplight on the table, from above. It costs the most, so it waits until something changes.
    const key = items.map((_, i) => `${Math.round(f.lit[i] * 40)}.${Math.round(seen(i) * 20)}`).join();
    if (key !== this.mapKey) {
      this.mapKey = key;
      const u = g.use("map");
      lights(u);
      gl.uniform1i(u("uM"), m);
      gl.uniform4fv(u("uItem[0]"), place);
      g.quad(this.map);
    }
    // 2. The shine of each flame on the wood, and lamplight on the wall.
    let u = g.use("sheen");
    lights(u);
    gl.uniformMatrix4fv(u("uInv"), false, cam.inverse);
    gl.uniform3fv(u("uEye"), cam.eye);
    g.quad(this.sheen);

    // 3. The room, then what stands in it.
    const smooth = this.smooth!, w = this.canvas.width, h = this.canvas.height, into = { fb: smooth.fb, tex: this.scene.tex, w, h };
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth.fb);
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    u = g.use("room");
    g.bind(0, this.map.tex);
    g.bind(1, this.sheen.tex);
    g.bind(2, this.wood);
    gl.uniform1i(u("uMap"), 0);
    gl.uniform1i(u("uSheen"), 1);
    gl.uniform1i(u("uWood"), 2);
    gl.uniform4fv(u("uArea"), WOOD_AREA);
    gl.uniformMatrix4fv(u("uInv"), false, cam.inverse);
    const shared = () => {
      gl.uniform3fv(u("uEye"), cam.eye);
      gl.uniform1f(u("uMoon"), lamps ? 0.075 : 0.02);
      gl.uniform1f(u("uDay"), day);
      gl.uniform1f(u("uGlow"), glowing);
      gl.uniform3f(u("uBeam"), f.beam, f.reach, this.opts.side === "R" ? -1 : 1);
    };
    shared();
    const ring = f.ring && items[f.ring.at];
    gl.uniform4f(u("uRing"), ring ? ring.x : 0, ring ? ring.u : 0, ring ? ring.sizeCm * 0.72 : 0, ring ? f.ring!.strength : 0);
    gl.uniform1f(u("uTurn"), f.ring ? f.ring.turn : -1);
    g.quad(into);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    u = g.use("mesh");
    lights(u);
    shared();
    g.bind(0, this.map.tex);
    gl.uniform1i(u("uMap"), 0);
    gl.uniformMatrix4fv(u("uVP"), false, cam.vp);
    gl.uniform1f(u("uCut"), this.opts.cut ? (this.opts.side === "R" ? -1 : 1) : 0);
    gl.uniform1f(u("uClear"), lamps ? (this.opts.large ? 0.85 : 0.42) : 0);
    const rows = (list: number[], into: WebGLBuffer) => {
      const a = new Float32Array(list.length * 8);
      list.forEach((i, k) => { const it = items[i]; a.set([it.x, it.u, it.sizeCm, 0, f.lit[i], seen(i), f.rock ? f.rock[i] : 0, f.over === i ? 1 : 0], k * 8); });
      gl.bindBuffer(gl.ARRAY_BUFFER, into);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, a);
      return list.length;
    };
    for (const mesh of this.meshes) {
      const k = rows(mesh.rows.filter((i) => seen(i) > 0.01).sort((a, b) => items[a].u - items[b].u), mesh.inst);
      if (!k) continue;
      gl.bindVertexArray(mesh.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, k);
    }
    // 4. Flames over lamps, steam over full cups.
    if (lamps || this.theme === "cups") {
      const k = rows(items.map((_, i) => i).filter((i) => f.lit[i] > 0.02 && seen(i) > 0.01).sort((a, b) => items[a].u - items[b].u), this.flames.inst);
      if (k) {
        u = g.use("flames");
        gl.uniformMatrix4fv(u("uVP"), false, cam.vp);
        gl.uniform3fv(u("uRight"), cam.right);
        gl.uniform3fv(u("uUp"), cam.up);
        gl.uniform1f(u("uAbove"), f.above);
        gl.uniform1f(u("uT"), f.t);
        gl.uniform1f(u("uKind"), lamps ? 0 : 1);
        gl.depthMask(false);
        gl.bindVertexArray(this.flames.vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k);
        gl.depthMask(true);
      }
    }
    gl.disable(gl.DEPTH_TEST);
    // 5. The edges of the view, then smooth it, let it glow, and put it on the screen.
    gl.blendFunc(gl.ONE, gl.SRC_ALPHA);
    u = g.use("window");
    gl.uniform1f(u("uDay"), day);
    gl.uniform1f(u("uWindow"), f.above > 0 ? 9 : cam.window);
    gl.uniform1f(u("uDim"), f.dim ?? 1);
    g.quad(into);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.scene.fb);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.glow.toScreen(this.scene);
  }

  /** The item that's seen at a point on the screen (x and y from -1 to 1), or -1: an apple is as tall as it's wide, so what's under a
   *  finger can stand well below it, and the nearer one hides the one behind. Beside them all it's the closest, because a fingertip is
   *  wider than a lamp. */
  at(x: number, y: number): number {
    const { vp } = this.cam, aspect = this.canvas.width / this.canvas.height;
    let on = -1, near = Infinity, beside = -1, gap = Infinity;
    this.items.forEach(({ x: px, u, sizeCm: s }, i) => {
      const foot = project(vp, px, s * 0.2, u), wide = Math.abs(project(vp, px + s / 2, s * 0.2, u).x - foot.x) * aspect;
      let off = Infinity;                                          // how far from its edge, seen from here
      for (const [r, h] of this.outline) {
        const c = project(vp, px, h * s, u), side = project(vp, px + r * s, h * s, u), front = project(vp, px, h * s, u + r * s), back = project(vp, px, h * s, u - r * s);
        const dx = (x - c.x) * aspect, dy = y - (front.y + back.y) / 2, e = Math.hypot(dx / ((side.x - c.x) * aspect), dy / ((back.y - front.y) / 2));
        off = Math.min(off, e <= 1 ? 0 : Math.hypot(dx, dy) * (1 - 1 / e));
      }
      if (off === 0) { if (foot.w < near) { near = foot.w; on = i; } }
      else if (off < gap && (off < 0.25 * wide || Math.hypot((x - foot.x) * aspect, y - foot.y) < 1.25 * wide)) { gap = off; beside = i; }
    });
    return on >= 0 ? on : beside;
  }
  /** Where an item is on the screen (-1 to 1), at the height of its wick; and its right-hand edge. */
  where(i: number) { const it = this.items[i]; return project(this.cam.vp, it.x, it.sizeCm * LAMP_WICK, it.u); }
  edge(i: number) { const it = this.items[i]; return project(this.cam.vp, it.x + it.sizeCm / 2, it.sizeCm * LAMP_WICK, it.u); }
  /** How many centimetres of table the screen is wide, at the middle of the table: a drag moves it by as much. */
  width(): number { return 2 / Math.abs(project(this.cam.vp, 1, 0, 0).x - project(this.cam.vp, 0, 0, 0).x); }

  dispose() { this.g.dispose(); }
}

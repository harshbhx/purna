// Flat things, drawn together: words, the petals of the mark, outlines, shadows, glows, cursors. Each is a rectangle in the
// room with a piece of the sheet on it. All of them are one draw, whatever their number.
import { BufferAttribute, DoubleSide, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial, type Matrix4 } from "three";
import { toward } from "./ease";
import type { Cut, Sheet } from "./sheet";

const VS = `precision highp float;
uniform mat4 projectionMatrix, modelViewMatrix;
in vec2 p; in vec4 iO; in vec4 iX; in vec4 iY; in vec4 iCut; in vec4 iInk;
out vec2 vCut; out vec2 vP; flat out vec4 vInk; flat out float vAdd; flat out float vSweep;
void main(){
  if (iInk.a < 0.004) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vCut = iCut.xy + iCut.zw * vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); vP = p; vInk = iInk; vAdd = iX.w; vSweep = iY.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(iO.xyz + iX.xyz * p.x + iY.xyz * p.y, 1.);
}`;
const FS = `precision highp float;
in vec2 vCut; in vec2 vP; flat in vec4 vInk; flat in float vAdd; flat in float vSweep; out vec4 o; uniform sampler2D uSheet;
void main(){
  float a = texture(uSheet, vCut, -0.6).r * vInk.a;                                         // a little sharper than usual: words are what people came to read
  if (vSweep < 1.) { float at = atan(vP.x, vP.y) / 6.2831853; at = at < 0. ? at + 1. : at; a *= smoothstep(vSweep + 0.004, vSweep - 0.004, at); }
  o = vec4(vInk.rgb * a, a * (1. - vAdd));
}`;

/** One flat thing. Its place is given in a frame: a matrix whose x is right, y is up along it, and z comes out of it. */
export class Mark {
  constructor(private m: Marks, private i: number) {}
  /** Its middle and its size, in the frame's own units. `turn`: radians, clockwise as you look at it. */
  at(f: Matrix4, x: number, y: number, z: number, w: number, h: number, turn = 0): this {
    const e = f.elements, o = this.i * 4, { O, X, Y } = this.m, c = Math.cos(turn), s = Math.sin(turn), hw = w / 2, hh = h / 2;
    for (let k = 0; k < 3; k++) {
      const ax = e[k], ay = e[4 + k];
      O[o + k] = ax * x + ay * y + e[8 + k] * z + e[12 + k];
      X[o + k] = (ax * c - ay * s) * hw;
      Y[o + k] = (ax * s + ay * c) * hh;
    }
    this.m.moved = true;
    return this;
  }
  cut(c: Cut): this {
    const o = this.i * 4, { C } = this.m;
    C[o] = c.u; C[o + 1] = c.v; C[o + 2] = c.du; C[o + 3] = c.dv;
    this.m.moved = true;
    return this;
  }
  /** r, g, b from 0 to 1, as the screen shows them. */
  ink(rgb: readonly number[]): this { this.m.I.set(rgb, this.i * 4); this.m.moved = true; return this; }
  alpha(a: number): this { const o = this.i * 4 + 3; if (this.m.I[o] !== a) { this.m.I[o] = a; this.m.moved = true; } return this; }
  /** Takes its alpha a step nearer to what's asked, over `s` seconds from none to all. */
  fade(to: number, dt: number, s = 0.25): this { return this.alpha(toward(this.m.I[this.i * 4 + 3], to, dt / s)); }
  /** 1: only adds light, the way a glow does. */
  glow(v: number): this { this.m.X[this.i * 4 + 3] = v; this.m.moved = true; return this; }
  /** How much of it shows, clockwise from the top: 1 is all of it. */
  sweep(v: number): this { this.m.Y[this.i * 4 + 3] = v; this.m.moved = true; return this; }
}

export class Marks {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  readonly O: Float32Array; readonly X: Float32Array; readonly Y: Float32Array; readonly C: Float32Array; readonly I: Float32Array;
  moved = true;
  private all: InstancedBufferAttribute[] = [];
  private used = 0;

  constructor(sheet: Sheet, private room: number, order: number, depthTest = true) {
    const g = new InstancedBufferGeometry(), slot = (name: string) => {
      const a = new InstancedBufferAttribute(new Float32Array(room * 4), 4);
      a.setUsage(35048);                                                                    // DYNAMIC_DRAW
      g.setAttribute(name, a);
      this.all.push(a);
      return a.array as Float32Array;
    };
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    this.O = slot("iO");
    this.X = slot("iX");
    this.Y = slot("iY");
    this.C = slot("iCut");
    this.I = slot("iInk");
    g.instanceCount = 0;
    const m = new RawShaderMaterial({ name: "words and marks", glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uSheet: { value: sheet.texture } }, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest, side: DoubleSide });
    this.mesh = new Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
  }

  take(): Mark {
    if (this.used >= this.room) throw new Error("no room for another mark");
    const i = this.used++;
    this.Y[i * 4 + 3] = 1;
    this.I.set([1, 1, 1, 0], i * 4);
    this.mesh.geometry.instanceCount = this.used;
    return new Mark(this, i);
  }
  /** Sends what moved. Once a frame. */
  flush() {
    if (!this.moved) return;
    this.moved = false;
    let any = false;
    for (let i = 3; i < this.used * 4 && !any; i += 4) any = this.I[i] >= 0.004;
    this.mesh.visible = any;                                                                // nothing to see is nothing to draw
    if (any) for (const a of this.all) a.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

/** "#rrggbb" as three numbers from 0 to 1. */
export const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

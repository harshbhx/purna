// Draws what floats across the table in the warm-up (components/purna/follow), in a browser: each thing by itself on a clear
// ground, as it is and as it is once it's been touched, and the table with nothing on it. They come from the live table's own
// shapes, light and camera (components/purna/table), so the warm-up and the round are one place. `make.mjs` runs it.
import { Gl, TONE, VS } from "@/lib/gl";
import { FLAMES, FLAME_VS, LIGHT_MAP, MAX_ITEMS, MAX_LIT, MESH, MESH_VS } from "@/components/purna/table/shaders";
import { shape } from "@/components/purna/table/shapes";
import { TableScene } from "@/components/purna/table/scene";
import type { Theme } from "../../../Assets/Scripts/Core/PurnaTypes";

/** What a picture of one thing shows (cm across), how big the thing in it is, and how high the middle of the picture is above the
 *  table. components/purna/follow/lanes.ts places it by the same numbers. */
const FRAME_CM = 10.5, SIZE_CM = 6, MIDDLE_CM = 1.4;
/** Seen from where somebody sits: 70 cm away, looking down at 38 degrees. */
const FAR = 70, DOWN = (38 * Math.PI) / 180;

function seenFrom(): { eye: number[]; vp: Float32Array; right: number[]; up: number[] } {
  const eye = [0, MIDDLE_CM + FAR * Math.sin(DOWN), FAR * Math.cos(DOWN)], f = [0, -Math.sin(DOWN), -Math.cos(DOWN)], r = [1, 0, 0], u = [0, Math.cos(DOWN), -Math.sin(DOWN)];
  const half = FRAME_CM / 2 / FAR, n = 4, z = 400, a = (z + n) / (n - z), b = (2 * z * n) / (n - z), vp = new Float32Array(16), dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  for (let c = 0; c < 3; c++) { vp[c * 4] = r[c] / half; vp[c * 4 + 1] = u[c] / half; vp[c * 4 + 2] = -a * f[c]; vp[c * 4 + 3] = f[c]; }
  vp[12] = -dot(r, eye) / half; vp[13] = -dot(u, eye) / half; vp[14] = a * dot(f, eye) + b; vp[15] = -dot(f, eye);
  return { eye, vp, right: r, up: u };
}

/** The light of a whole table, without the table: colours carry their own cover (premultiplied). */
const CLEAR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uScene;
${TONE}
void main(){ vec4 t = texture(uScene, vUv); float a = min(t.a, 1.); o = vec4(toScreen(a > 0.001 ? t.rgb / t.a : vec3(0.)) * a, a); }`;

/** One thing, `lit` or not, as a PNG. */
export function cut(theme: Theme, lit: boolean, px: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = px;
  const g = new Gl(canvas, { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }), gl = g.gl, lamps = theme === "lamps", cam = seenFrom();
  g.add("map", VS, LIGHT_MAP);
  g.add("mesh", MESH_VS, MESH, ["aPos", "aNor", "aMat", "iPlace", "iState"]);
  g.add("flames", FLAME_VS, FLAMES, ["p", "", "", "iPlace", "iState"]);
  g.add("clear", VS, CLEAR);
  // As in scene.ts: the lamplight, and a little of the table's own.
  const lamp = new Float32Array(MAX_LIT * 4), things = new Float32Array(MAX_ITEMS * 4), on = lit && lamps;
  things.set([0, 0, SIZE_CM, 1]);
  if (on) lamp.set([0, 0, 62, SIZE_CM]);
  const lights = (u: (n: string) => WebGLUniformLocation | null) => { gl.uniform1i(u("uN"), on ? 1 : 0); gl.uniform4fv(u("uLamp[0]"), lamp); };
  const map = g.target(224, 160);
  let u = g.use("map");
  lights(u);
  gl.uniform1i(u("uM"), 1);
  gl.uniform4fv(u("uItem[0]"), things);
  g.quad(map);
  const colour = gl.createRenderbuffer()!, depth = gl.createRenderbuffer()!, fb = gl.createFramebuffer()!, flat = g.target(px, px);
  gl.bindRenderbuffer(gl.RENDERBUFFER, colour);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.RGBA16F, px, px);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.DEPTH_COMPONENT24, px, px);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colour);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.viewport(0, 0, px, px);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const inst = gl.createBuffer()!, each = () => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (const [at, from] of [[3, 0], [4, 16]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 32, from); gl.vertexAttribDivisor(at, 1); } };
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, SIZE_CM, 0, lit ? 1 : 0, 1, 0, 0]), gl.STATIC_DRAW);
  const s = shape(theme, null), vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, s.data, gl.STATIC_DRAW);
  for (const [at, size, from] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 32, from); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.index, gl.STATIC_DRAW);
  each();
  u = g.use("mesh");
  lights(u);
  g.bind(0, map.tex);
  gl.uniform1i(u("uMap"), 0);
  gl.uniformMatrix4fv(u("uVP"), false, cam.vp);
  gl.uniform3fv(u("uEye"), cam.eye);
  gl.uniform1f(u("uMoon"), lamps ? 0.075 : 0.02);
  gl.uniform1f(u("uDay"), lamps ? 0 : 0.34);
  gl.uniform1f(u("uGlow"), 1);
  gl.uniform3f(u("uBeam"), 0, -20, 1);
  gl.uniform1f(u("uCut"), 0);
  gl.uniform1f(u("uClear"), lamps ? 0.6 : 0);
  gl.drawElementsInstanced(gl.TRIANGLES, s.index.length, gl.UNSIGNED_SHORT, 0, 1);
  if (lit && (lamps || theme === "cups")) {
    const quad = gl.createVertexArray()!;
    gl.bindVertexArray(quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    each();
    u = g.use("flames");
    gl.uniformMatrix4fv(u("uVP"), false, cam.vp);
    gl.uniform3fv(u("uRight"), cam.right);
    gl.uniform3fv(u("uUp"), cam.up);
    gl.uniform1f(u("uAbove"), 0);
    gl.uniform1f(u("uT"), 1.7);
    gl.uniform1f(u("uKind"), lamps ? 0 : 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
  }
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat.fb);
  gl.blitFramebuffer(0, 0, px, px, 0, 0, px, px, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  u = g.use("clear");
  g.bind(0, flat.tex);
  gl.uniform1i(u("uScene"), 0);
  g.quad(null);
  const png = canvas.toDataURL("image/png");
  g.dispose();
  return png;
}

/** The table with nothing on it, all of it in the light: by night for the lamps, by day for everything else. */
export function bare(theme: Theme, w: number, h: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const s = new TableScene(canvas, {}, true);
  // One thing far off the table: with none at all, the scene would never work out how the light falls on the wood.
  s.place([{ id: 1, space: "near", x: 900, u: 900, kind: "whole", chip: null, side: "R", sizeCm: 1 }], theme);
  s.draw({ cx: 0, above: 1e-6, lit: [0], beam: 0, reach: -20, dim: 1, t: 1.7 });
  const png = canvas.toDataURL("image/png");
  s.dispose();
  return png;
}

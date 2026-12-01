// The night table, relit. Blender drew the room once per light (scripts/plates.py); this adds those
// pictures up with a weight each, draws the flames, lets bright things glow the way a lens does, and
// maps the result to the screen. Every frame is a pure function of the `Look` it is given.

export interface PlatePass { name: string; kind: string; max: number }
export interface Lamp { x: number; y: number; h: number; dist: number; blur: number; side: "L" | "R"; pass: string; tx: number; ty: number }
export interface PlateMeta {
  id: string; w: number; h: number; passes: PlatePass[]; lamps: Lamp[];
  chipped: { x: number; y: number; side: "L" | "R" }[];
  table: number[][]; centre: number[][];
  paper?: { corners: number[][]; marks: number[][] };
  screens?: Record<string, { corners: number[][]; pass: string }>;
}
export type RGB = [number, number, number];
export interface Flame { /** which lamp */ i: number; /** size, 0 to 1 (and a little over while it catches) */ a: number; /** flicker, about -1 to 1 */ f: number }
export interface Look {
  /** how strong each light is, by pass name; a missing pass is off */
  w: Record<string, number>;
  /** the colour of each light; lamps default to flame gold, the rest to white */
  tint?: Record<string, RGB>;
  flames?: Flame[];
  exposure?: number;
  /** the camera: zoom about (cx, cy), and a sideways drift in which near things move more than far ones */
  zoom?: number; cx?: number; cy?: number; drift?: [number, number];
  /** the quiet side: everything left of `edge` (plate px) loses its light and colour */
  quiet?: { edge: number; soft?: number; amount: number };
  bloom?: number; vignette?: number;
  /** blur the whole table by about this many pixels (a backdrop behind cards): done here, where it is cheap */
  soften?: number;
  /** seconds, for the flames' sway */
  time: number;
}
export const GOLD: RGB = [1.0, 0.56, 0.22];
/** How near a point is, the way depth.png stores it: 0 far, 1 at half a metre. */
export const nearness = (dist: number) => Math.min(1, Math.max(0, (1 / dist - 1 / 9) / (1 / 0.5 - 1 / 9)));
export const FOCUS = 0.32;

const VS = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const SCENE = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 vUv; out vec4 o;
uniform sampler2DArray uPlates; uniform sampler2D uDepth;
uniform int uN; uniform int uLayer[16]; uniform vec3 uGain[16];
uniform vec2 uRes; uniform vec3 uCam; uniform vec2 uDrift; uniform float uFocus;
uniform int uF; uniform vec4 uFlame[12]; uniform vec4 uFlame2[12];
uniform float uTime; uniform vec4 uQuiet;

// one oil flame. l: across and up from the wick tip, in flame heights.
vec4 flame(vec2 l, float amt, float flick, float blur, float seed) {
  float t = uTime;
  float sway = 0.050 * sin(t * 5.1 + seed * 9.0) + 0.034 * sin(t * 9.7 + seed * 5.0) + 0.016 * sin(t * 21.0 + seed * 2.0);
  float hgt = amt * (1.0 + 0.11 * flick + 0.03 * sin(t * 13.0 + seed * 7.0));
  float y = l.y / max(hgt, 1e-3);
  if (y < -0.3 || y > 1.35 || abs(l.x) > 0.7) return vec4(0.);
  float yy = clamp(y, 0., 1.);
  float x = l.x - sway * yy * yy * 1.25;
  // a teardrop: round where it sits on the wick, a long taper to the tip
  float w = (0.42 * pow(yy, 0.52) * pow(1.0 - yy, 0.78) + 0.014) * (0.8 + 0.2 * min(amt, 1.0));
  float d = abs(x) / w;
  float soft = 0.30 + blur;
  float body = smoothstep(1.0 + soft * 0.6, 1.0 - soft, d) * smoothstep(-0.07 - blur * 0.2, 0.05, y) * smoothstep(1.03 + blur * 0.1, 0.86, y);
  float core = smoothstep(0.82, 0.05, d) * smoothstep(0.10, 0.36, y) * smoothstep(0.97, 0.42, y);
  float foot = smoothstep(0.30, 0.02, y);                       // the dim blue foot around the wick
  vec3 col = mix(vec3(1.0, 0.30, 0.035) * 3.4, vec3(1.0, 0.66, 0.26) * 13.0, core);
  col = mix(col, vec3(0.16, 0.30, 1.0) * 1.3, foot * 0.88);
  col *= 0.9 + 0.1 * flick;
  return vec4(col * body, body);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;                    // this pixel, in plate pixels from the top left
  vec2 q0 = (p - uCam.yz) / uCam.x + uCam.yz;
  float d = texture(uDepth, vec2(q0.x, uRes.y - q0.y) / uRes).r;
  vec2 q = q0 - uDrift * (d - uFocus);
  d = texture(uDepth, vec2(q.x, uRes.y - q.y) / uRes).r;
  q = q0 - uDrift * (d - uFocus);
  vec2 uv = vec2(q.x, uRes.y - q.y) / uRes;
  vec3 c = vec3(0.);
  for (int k = 0; k < 16; k++) {
    if (k >= uN) break;
    vec3 t = texture(uPlates, vec3(uv, float(uLayer[k]))).rgb;
    c += t * t * t * uGain[k];
  }
  for (int k = 0; k < 12; k++) {
    if (k >= uF) break;
    vec4 f = uFlame[k]; vec4 g = uFlame2[k];
    vec2 l = vec2(q.x - f.x, f.y - q.y) / f.z;
    vec4 fl = flame(l, f.w, g.x, g.y, g.z);
    c = c * (1.0 - fl.a * 0.85) + fl.rgb;
  }
  // the quiet side
  float m = smoothstep(uQuiet.x + uQuiet.y, uQuiet.x - uQuiet.y, q.x) * uQuiet.z;
  float L = dot(c, vec3(.2126, .7152, .0722));
  c = mix(c, vec3(L) * vec3(0.55, 0.62, 0.78) * 0.16, m);
  o = vec4(max(c, 0.), 1.);
}`;

const DOWN = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 4.;
  c += texture(uTex, vUv + uPx * vec2(-1., -1.)).rgb + texture(uTex, vUv + uPx * vec2(1., -1.)).rgb;
  c += texture(uTex, vUv + uPx * vec2(-1., 1.)).rgb + texture(uTex, vUv + uPx * vec2(1., 1.)).rgb;
  o = vec4(c / 8., 1.);
}`;

const UP = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform sampler2D uAdd; uniform vec2 uPx; uniform vec3 uTint;
void main(){
  vec3 c = texture(uTex, vUv + uPx * vec2(-2., 0.)).rgb + texture(uTex, vUv + uPx * vec2(2., 0.)).rgb + texture(uTex, vUv + uPx * vec2(0., -2.)).rgb + texture(uTex, vUv + uPx * vec2(0., 2.)).rgb;
  c += 2. * (texture(uTex, vUv + uPx * vec2(-1., 1.)).rgb + texture(uTex, vUv + uPx * vec2(1., 1.)).rgb + texture(uTex, vUv + uPx * vec2(-1., -1.)).rgb + texture(uTex, vUv + uPx * vec2(1., -1.)).rgb);
  o = vec4(c / 12. + texture(uAdd, vUv).rgb * uTint, 1.);
}`;

const FINAL = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene; uniform sampler2D uBloom; uniform float uExposure; uniform float uBloomAmt; uniform float uVig; uniform float uSeed;
uniform sampler2D uSoft; uniform vec2 uSoftPx; uniform float uSoften;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 c = texture(uScene, vUv).rgb;
  if (uSoften > 0.) {   // a smaller copy of the picture, read back through four taps so it comes up smooth
    vec3 b = texture(uSoft, vUv + uSoftPx * vec2(.5, .5)).rgb + texture(uSoft, vUv + uSoftPx * vec2(-.5, .5)).rgb + texture(uSoft, vUv + uSoftPx * vec2(.5, -.5)).rgb + texture(uSoft, vUv + uSoftPx * vec2(-.5, -.5)).rgb;
    c = mix(c, b * .25, uSoften);
  }
  c += texture(uBloom, vUv).rgb * uBloomAmt;
  c *= uExposure;
  // the hottest parts lose colour before they clip, as on film
  float mx = max(c.r, max(c.g, c.b));
  c = mix(c, vec3(mx), smoothstep(3.0, 30.0, mx) * 0.55);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  vec2 v = vUv - .5; v.x *= 1.25;
  c *= 1.0 - uVig * smoothstep(0.25, 0.95, length(v));
  c += (hash(vUv * vec2(1920., 1080.) + uSeed) - .5) / 255. * 1.6;   // a breath of noise, so dark gradients never band
  o = vec4(c, 1.);
}`;

interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }

export class StageGL {
  private gl: WebGL2RenderingContext;
  private prog: Record<string, WebGLProgram> = {};
  private loc: Record<string, Record<string, WebGLUniformLocation | null>> = {};
  private plates: WebGLTexture; private depth: WebGLTexture;
  private scene!: Target; private down: Target[] = []; private up: Target[] = [];
  private layerOf: Record<string, number> = {};
  constructor(private canvas: HTMLCanvasElement, private meta: PlateMeta, images: HTMLImageElement[], depth: HTMLImageElement) {
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is needed for the stage (render with --gl=angle)");
    this.gl = gl;
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("float render targets are needed for the stage");
    for (const [k, fs] of Object.entries({ scene: SCENE, down: DOWN, up: UP, final: FINAL })) this.prog[k] = this.link(VS, fs);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    for (const p of Object.values(this.prog)) { const a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const iw = images[0].naturalWidth, ih = images[0].naturalHeight;
    this.plates = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.plates);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, iw, ih, images.length);
    images.forEach((im, i) => { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, iw, ih, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); this.layerOf[meta.passes[i].name] = i; });
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.depth = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, depth); this.params();
    const W = canvas.width, H = canvas.height;
    this.scene = this.target(W, H);
    let w = W, h = H;
    for (let i = 0; i < 7; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.down.push(this.target(w, h)); this.up.push(this.target(w, h)); }
  }
  private params() { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  private link(vs: string, fs: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("stage shader: " + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("stage program: " + gl.getProgramInfoLog(p));
    return p;
  }
  private target(w: number, h: number): Target {
    const gl = this.gl, tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); this.params();
    const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }
  private use(name: string) {
    const gl = this.gl, p = this.prog[name]; gl.useProgram(p);
    const cache = (this.loc[name] ??= {});
    return (u: string) => (u in cache ? cache[u] : (cache[u] = gl.getUniformLocation(p, u)));
  }
  private quad(t: Target | null) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  private bind(unit: number, tex: WebGLTexture, array = false) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(array ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, tex); }

  draw(look: Look) {
    const gl = this.gl, m = this.meta;
    // 1. add up the lights, draw the flames
    let u = this.use("scene");
    const layers: number[] = [], gains: number[] = [];
    for (const p of m.passes) {
      const w = look.w[p.name] ?? 0;
      if (w <= 0.0005 || layers.length >= 16) continue;
      const t = look.tint?.[p.name] ?? (p.kind === "lamp" ? GOLD : [1, 1, 1]);
      layers.push(this.layerOf[p.name]); gains.push(t[0] * w * p.max, t[1] * w * p.max, t[2] * w * p.max);
    }
    while (layers.length < 16) { layers.push(0); gains.push(0, 0, 0); }
    this.bind(0, this.plates, true); this.bind(1, this.depth);
    gl.uniform1i(u("uPlates"), 0); gl.uniform1i(u("uDepth"), 1);
    gl.uniform1i(u("uN"), Math.min(16, m.passes.filter((p) => (look.w[p.name] ?? 0) > 0.0005).length));
    gl.uniform1iv(u("uLayer[0]"), layers); gl.uniform3fv(u("uGain[0]"), gains);
    gl.uniform2f(u("uRes"), m.w, m.h);
    gl.uniform3f(u("uCam"), look.zoom ?? 1, look.cx ?? m.w / 2, look.cy ?? m.h / 2);
    gl.uniform2f(u("uDrift"), look.drift?.[0] ?? 0, look.drift?.[1] ?? 0); gl.uniform1f(u("uFocus"), FOCUS);
    const fl = (look.flames ?? []).filter((f) => f.a > 0.01).slice(0, 12);
    const a: number[] = [], b: number[] = [];
    for (const f of fl) { const l = m.lamps[f.i]; a.push(l.x, l.y, l.h, f.a); b.push(f.f, Math.min(0.9, l.blur / Math.max(4, l.h * 0.42)), f.i * 1.7 + 0.3, 0); }
    while (a.length < 48) { a.push(0, 0, 1, 0); b.push(0, 0, 0, 0); }
    gl.uniform1i(u("uF"), fl.length); gl.uniform4fv(u("uFlame[0]"), a); gl.uniform4fv(u("uFlame2[0]"), b);
    gl.uniform1f(u("uTime"), look.time);
    gl.uniform4f(u("uQuiet"), look.quiet?.edge ?? 0, look.quiet?.soft ?? 90, look.quiet?.amount ?? 0, 0);
    this.quad(this.scene);
    // 2. glow: shrink the picture step by step, then grow it back, adding each size on the way up
    u = this.use("down");
    let src = this.scene;
    for (const t of this.down) { this.bind(0, src.tex); gl.uniform1i(u("uTex"), 0); gl.uniform2f(u("uPx"), 0.5 / src.w, 0.5 / src.h); this.quad(t); src = t; }
    u = this.use("up");
    const n = this.down.length;
    let prev = this.down[n - 1];
    for (let i = n - 2; i >= 0; i--) {
      const k = i / (n - 2);                                  // 0 = the tight glow, 1 = the widest
      this.bind(0, prev.tex); this.bind(1, this.down[i].tex);
      gl.uniform1i(u("uTex"), 0); gl.uniform1i(u("uAdd"), 1); gl.uniform2f(u("uPx"), 0.5 / prev.w, 0.5 / prev.h);
      const wt = 0.55 + 0.45 * (1 - k);                       // wide glows are fainter and redder, like halation in film
      gl.uniform3f(u("uTint"), wt, wt * (1 - 0.30 * k), wt * (1 - 0.52 * k));
      this.quad(this.up[i]); prev = this.up[i];
    }
    // 3. to the screen
    u = this.use("final");
    this.bind(0, this.scene.tex); this.bind(1, prev.tex);
    gl.uniform1i(u("uScene"), 0); gl.uniform1i(u("uBloom"), 1);
    // which smaller copy has texels about `soften` pixels wide, at this canvas size
    const soft = look.soften ?? 0, lv = Math.max(0, Math.min(n - 1, Math.round(Math.log2(Math.max(1, (soft * this.canvas.width) / m.w / 2)))));
    this.bind(2, this.down[lv].tex); gl.uniform1i(u("uSoft"), 2);
    gl.uniform2f(u("uSoftPx"), 1 / this.down[lv].w, 1 / this.down[lv].h); gl.uniform1f(u("uSoften"), soft > 0 ? 1 : 0);
    gl.uniform1f(u("uExposure"), look.exposure ?? 1); gl.uniform1f(u("uBloomAmt"), look.bloom ?? 0.085);
    gl.uniform1f(u("uVig"), look.vignette ?? 0.42); gl.uniform1f(u("uSeed"), Math.floor(look.time * 30) * 0.618);
    this.quad(null); gl.flush();
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}

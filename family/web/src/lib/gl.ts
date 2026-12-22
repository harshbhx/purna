// The WebGL2 parts that the home page's picture and the table you play on share, so both look like one place: programs
// and targets, the oil flame, the glow a lens gives bright things, and the curve that maps light to the screen.

export const GOLD = [1.0, 0.56, 0.22], MOON = [0.5, 0.66, 1.0];
/** Sizes the glow is built from, each half the last. */
const LEVELS = 5;

export const VS = `#version 300 es
in vec2 p; out vec2 vUv; void main(){ vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

/** GLSL: `flame(l, amt, seed, t)`, one oil flame. l: across and up from the wick, in flame heights; t: seconds. */
export const FLAME = `
vec4 flame(vec2 l, float amt, float seed, float t) {
  float sway = 0.045 * sin(t * 2.1 + seed * 9.0) + 0.03 * sin(t * 3.7 + seed * 5.0);
  float hgt = amt * (1.0 + 0.05 * sin(t * 2.9 + seed * 7.0));
  float y = l.y / max(hgt, 1e-3);
  if (y < -0.3 || y > 1.35 || abs(l.x) > 0.7) return vec4(0.);
  float yy = clamp(y, 0., 1.);
  float x = l.x - sway * yy * yy * 1.25;
  float w = 0.40 * pow(yy, 0.52) * pow(1.0 - yy, 0.78) + 0.014;
  float d = abs(x) / w;
  float body = smoothstep(1.22, 0.62, d) * smoothstep(-0.07, 0.05, y) * smoothstep(1.03, 0.86, y);
  float core = smoothstep(0.82, 0.05, d) * smoothstep(0.10, 0.36, y) * smoothstep(0.97, 0.42, y);
  float foot = smoothstep(0.30, 0.02, y);
  vec3 col = mix(vec3(1.0, 0.30, 0.035) * 3.4, vec3(1.0, 0.66, 0.26) * 12.0, core);
  col = mix(col, vec3(0.16, 0.30, 1.0) * 1.3, foot * 0.88);
  return vec4(col * body, body);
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

/** GLSL: `toScreen(c)`, from light to what a screen shows. */
export const TONE = `
vec3 toScreen(vec3 c){
  float mx = max(c.r, max(c.g, c.b));
  c = mix(c, vec3(mx), smoothstep(3.0, 30.0, mx) * 0.55);         // the hottest parts lose colour first, as on film
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}`;

const FINAL = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uScene; uniform sampler2D uBloom;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
${TONE}
void main(){
  vec3 c = toScreen(texture(uScene, vUv).rgb + texture(uBloom, vUv).rgb * 0.075);
  c += (hash(vUv * vec2(1920., 1080.)) - .5) / 255. * 1.6;         // a breath of noise, so dark walls don't band
  o = vec4(c, 1.);
}`;

export interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }
export type Uniform = (name: string) => WebGLUniformLocation | null;

/** Programs, targets and the full-screen quad for one canvas. Throws where float targets aren't supported. */
export class Gl {
  readonly gl: WebGL2RenderingContext;
  private prog: Record<string, WebGLProgram> = {};
  private loc: Record<string, Record<string, WebGLUniformLocation | null>> = {};
  private vao: WebGLVertexArrayObject;

  constructor(readonly canvas: HTMLCanvasElement, options: WebGLContextAttributes = {}) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power", ...options });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("no WebGL2 with float targets");
    this.gl = gl;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }

  /** Builds a program; attributes are bound in the order given ("" leaves a slot for another program). */
  add(name: string, vs: string, fs: string, attributes: string[] = ["p"]) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name} shader: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    attributes.forEach((a, i) => { if (a) gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name} program: ${gl.getProgramInfoLog(p)}`);
    this.prog[name] = p;
  }
  use(name: string): Uniform {
    const gl = this.gl, p = this.prog[name];
    gl.useProgram(p);
    const cache = (this.loc[name] ??= {});
    return (u) => (u in cache ? cache[u] : (cache[u] = gl.getUniformLocation(p, u)));
  }
  params(kind: number, wrap?: number) {
    const gl = this.gl;
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, wrap ?? gl.CLAMP_TO_EDGE);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, wrap ?? gl.CLAMP_TO_EDGE);
  }
  target(w: number, h: number): Target {
    const gl = this.gl, tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    this.params(gl.TEXTURE_2D);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }
  free(t: Target) { this.gl.deleteFramebuffer(t.fb); this.gl.deleteTexture(t.tex); }
  bind(unit: number, tex: WebGLTexture, kind: number = this.gl.TEXTURE_2D) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(kind, tex);
  }
  /** Fills a target, or the canvas, with the current program. */
  quad(t: Target | null) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  dispose() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }
}

/** Shrinks a scene step by step, grows it back adding each size on the way up, and puts the result on the canvas. */
export class Glow {
  private down: Target[] = [];
  private up: Target[] = [];
  constructor(private g: Gl) {
    g.add("down", VS, DOWN);
    g.add("up", VS, UP);
    g.add("final", VS, FINAL);
    this.resize();
  }
  /** Follows the canvas's size. */
  resize() {
    for (const t of [...this.down, ...this.up]) this.g.free(t);
    this.down = [];
    this.up = [];
    let w = this.g.canvas.width, h = this.g.canvas.height;
    for (let i = 0; i < LEVELS; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      this.down.push(this.g.target(w, h));
      this.up.push(this.g.target(w, h));
    }
  }
  toScreen(scene: Target) {
    const { g } = this, gl = g.gl;
    let u = g.use("down"), src = scene;
    for (const t of this.down) {
      g.bind(0, src.tex);
      gl.uniform1i(u("uTex"), 0);
      gl.uniform2f(u("uPx"), 0.5 / src.w, 0.5 / src.h);
      g.quad(t);
      src = t;
    }
    u = g.use("up");
    let prev = this.down[LEVELS - 1];
    for (let i = LEVELS - 2; i >= 0; i--) {
      const k = i / (LEVELS - 2), wt = 0.55 + 0.45 * (1 - k);     // wide glows are fainter and redder, like halation
      g.bind(0, prev.tex);
      g.bind(1, this.down[i].tex);
      gl.uniform1i(u("uTex"), 0);
      gl.uniform1i(u("uAdd"), 1);
      gl.uniform2f(u("uPx"), 0.5 / prev.w, 0.5 / prev.h);
      gl.uniform3f(u("uTint"), wt, wt * (1 - 0.3 * k), wt * (1 - 0.52 * k));
      g.quad(this.up[i]);
      prev = this.up[i];
    }
    u = g.use("final");
    g.bind(0, scene.tex);
    g.bind(1, prev.tex);
    gl.uniform1i(u("uScene"), 0);
    gl.uniform1i(u("uBloom"), 1);
    g.quad(null);
  }
}

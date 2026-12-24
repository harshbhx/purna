// Who draws the film at the top of the home page (film.ts): the graphics chip, or a plain canvas where there's no chip to ask.
// Both draw the same pictures in the same places. On the chip a picture is handed over once, a strip at a time so no frame waits
// for it, and from then on moving, turning and scaling it costs nothing: that's what keeps the page even under a finger.
import { MARK } from "@/lib/flower";

export const MARIGOLD = "#ffb11a", NIGHT = "#2a1140", WHITE = "#ffffff";
/** A picture that has been handed over. */
export interface Pic { wide: number; bitmap?: ImageBitmap; texture?: WebGLTexture }

export interface Painter {
  /** Takes a picture in, and says when it can be drawn. */
  take(b: ImageBitmap, ready: (p: Pic) => void): void;
  drop(p: Pic): void;
  /** A new frame, all marigold. `w`, `h` in page pixels, `ratio` of the screen's to those. */
  begin(w: number, h: number, ratio: number): void;
  picture(p: Pic, left: number, top: number, w: number, h: number, alpha: number): void;
  /** The plate: two pictures of it, each turned the rest of its way (degrees), and how much of the second. */
  plate(a: Pic, turnA: number, b: Pic | null, turnB: number, share: number, x: number, y: number, side: number): void;
  /** Night falling from the left edge as far as `to`, or from the top. */
  veil(w: number, h: number, down: boolean, amount: number): void;
  disc(x: number, y: number, r: number, alpha: number): void;
  /** One petal of a flower `r` wide, `angle` degrees clockwise from the top, grown to `k`. */
  petal(x: number, y: number, r: number, angle: number, k: number, ink: typeof NIGHT | typeof WHITE): void;
  dispose(): void;
}

const rad = (d: number) => (d * Math.PI) / 180;
/** The night's shades, from the edge it falls from: how dark, how dark further on, and where that is. */
const SHADES = { across: [0.94, 0.86, 0.62], down: [0.94, 0.86, 0.7] } as const;

// ---- the graphics chip ----------------------------------------------------------------------------------------------------
const VERTEX = `#version 300 es
in vec2 p; out vec2 v; uniform vec4 uBox; uniform vec2 uPivot, uSpin, uView;
void main(){
  v = p; vec2 q = (p - uPivot) * uBox.zw, at = (uBox.xy + vec2(uSpin.x * q.x - uSpin.y * q.y, uSpin.y * q.x + uSpin.x * q.y)) / uView * 2. - 1.;
  gl_Position = vec4(at.x, -at.y, 0., 1.);
}`;
const PAINT = { picture: 0, plate: 1, veil: 2, disc: 3, petal: 4 } as const;
const FRAGMENT = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform int uKind; uniform sampler2D uA, uB; uniform vec4 uTurn, uBox; uniform float uShare, uAlpha; uniform vec3 uInk;
vec4 turned(sampler2D t, vec2 c){ vec2 d = v - .5, q = vec2(c.x * d.x + c.y * d.y, c.x * d.y - c.y * d.x) + .5, e = step(vec2(0.), q) * step(q, vec2(1.)); return texture(t, q, -.35) * e.x * e.y; }
float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; }
void main(){
  if (uKind == ${PAINT.picture}) o = texture(uA, v) * uAlpha;
  // Added together in their shares, so a soft shadow in both pictures stays one shadow.
  else if (uKind == ${PAINT.plate}) o = turned(uA, uTurn.xy) * (1. - uShare) + turned(uB, uTurn.zw) * uShare;
  else if (uKind == ${PAINT.veil}) {
    float t = dot(v, uTurn.xy), a = (t < uInk.z ? mix(uInk.x, uInk.y, t / uInk.z) : mix(uInk.y, 0., (t - uInk.z) / (1. - uInk.z))) * uAlpha;
    a = clamp(a + grain(gl_FragCoord.xy) / 255., 0., 1.); o = vec4(vec3(31., 14., 50.) / 255. * a, a);      // a grain of dust, or a slow shade shows its steps
  } else if (uKind == ${PAINT.disc}) o = vec4(uInk, 1.) * clamp(uBox.z * .5 - 1. - length((v - .5) * uBox.zw) + .5, 0., 1.) * uAlpha;
  else o = vec4(uInk, 1.) * texture(uA, v).a * uAlpha;
}`;
/** The mark's petal, in its box of a hundred: where its own little picture is cut from it, and how it hangs on the middle. */
const PETAL = { left: 36.5, top: -0.5, w: 27, h: 44 };
/** A picture is handed over in strips of so many dots, and strips go on for so long in one frame (milliseconds). */
const STRIP = 400_000, HAND_MS = 4;
const ink = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

class Chip implements Painter {
  private program: WebGLProgram; private at: Record<string, WebGLUniformLocation | null> = {};
  private petals: Pic; private queue: { b: ImageBitmap; texture: WebGLTexture; row: number; ready: (p: Pic) => void }[] = [];
  private raf = 0; private ratio = 1; private h = 0; private w = 0; private bound: (WebGLTexture | null)[] = [null, null]; private all = new Set<WebGLTexture>(); private fresh: WebGLTexture[] = [];

  constructor(private canvas: HTMLCanvasElement, private gl: WebGL2RenderingContext) {
    const program = (this.program = gl.createProgram()!);
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("this chip can't draw it");
    gl.useProgram(program);
    for (const n of ["uBox", "uPivot", "uSpin", "uView", "uKind", "uA", "uB", "uTurn", "uShare", "uAlpha", "uInk"]) this.at[n] = gl.getUniformLocation(program, n);
    gl.uniform1i(this.at.uA, 0);
    gl.uniform1i(this.at.uB, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // The petal is drawn once, big, by the browser's own pen.
    const k = 512 / PETAL.h, c = document.createElement("canvas"), g = c.getContext("2d")!;
    c.width = Math.ceil(PETAL.w * k);
    c.height = 512;
    g.setTransform(k, 0, 0, k, -PETAL.left * k, -PETAL.top * k);
    g.fill(new Path2D(MARK));
    const texture = this.empty(c.width, c.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.petals = { wide: c.width, texture };
  }

  private bind(unit: 0 | 1, t: WebGLTexture) { if (this.bound[unit] === t) return; const { gl } = this; gl.activeTexture(unit ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); this.bound[unit] = t; }
  private empty(w: number, h: number): WebGLTexture {
    const { gl } = this, t = gl.createTexture()!;
    this.all.add(t);
    this.bind(0, t);
    gl.activeTexture(gl.TEXTURE0);
    gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  take(b: ImageBitmap, ready: (p: Pic) => void) { this.queue.push({ b, texture: this.empty(b.width, b.height), row: 0, ready }); if (!this.raf) this.raf = requestAnimationFrame(this.hand); }
  /** Hands over the next strips, as many as fit into a frame that has other things to do. */
  private hand = () => {
    this.raf = 0;
    const t0 = performance.now();
    do this.strip(); while (this.queue.length && performance.now() - t0 < HAND_MS);
    if (this.queue.length) this.raf = requestAnimationFrame(this.hand);
  };
  private strip() {
    const { gl, queue } = this, one = queue[0];
    if (!one || gl.isContextLost()) { this.queue = []; return; }
    const rows = Math.min(one.b.height - one.row, Math.max(1, Math.floor(STRIP / one.b.width)));
    this.bind(0, one.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, one.row);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, one.row, one.b.width, rows, gl.RGBA, gl.UNSIGNED_BYTE, one.b);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    one.row += rows;
    if (one.row >= one.b.height) {
      gl.generateMipmap(gl.TEXTURE_2D);
      queue.shift();
      const wide = one.b.width;
      one.b.close();
      this.fresh.push(one.texture);
      one.ready({ wide, texture: one.texture });
    }
  }
  drop(p: Pic) { this.bound = [null, null]; if (p.texture) { this.fresh = this.fresh.filter((t) => t !== p.texture); this.all.delete(p.texture); this.gl.deleteTexture(p.texture); } }

  begin(w: number, h: number, ratio: number) {
    const { gl, canvas } = this, W = Math.round(w * ratio), H = Math.round(h * ratio);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (this.w !== w || this.h !== h || this.ratio !== ratio) { gl.uniform2f(this.at.uView, W, H); gl.viewport(0, 0, W, H); }
    this.w = w; this.h = h; this.ratio = ratio;
    const [r, g, b] = ink(MARIGOLD);
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // Drawn once where nobody sees it: a chip does the last of the work on a picture when it's first used, and that shouldn't be
    // in the middle of a scroll. Only ever inside a frame: whatever is drawn between two frames is shown by itself, and the
    // plate would be gone for an instant.
    for (const t of this.fresh.splice(0)) { this.bind(0, t); this.quad("picture", -4, -4, 2, 2, 0); }
  }
  private quad(kind: keyof typeof PAINT, x: number, y: number, w: number, h: number, alpha: number, px = 0, py = 0, spin = 0) {
    const { gl, at, ratio: s } = this;
    gl.uniform1i(at.uKind, PAINT[kind]);
    gl.uniform4f(at.uBox, x * s, y * s, w * s, h * s);
    gl.uniform2f(at.uPivot, px, py);
    gl.uniform2f(at.uSpin, Math.cos(spin), Math.sin(spin));
    gl.uniform1f(at.uAlpha, alpha);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  picture(p: Pic, left: number, top: number, w: number, h: number, alpha: number) { this.bind(0, p.texture!); this.quad("picture", left, top, w, h, alpha); }
  plate(a: Pic, turnA: number, b: Pic | null, turnB: number, share: number, x: number, y: number, side: number) {
    const { gl, at } = this;
    this.bind(0, a.texture!);
    this.bind(1, (b ?? a).texture!);
    gl.uniform4f(at.uTurn, Math.cos(rad(turnA)), Math.sin(rad(turnA)), Math.cos(rad(turnB)), Math.sin(rad(turnB)));
    gl.uniform1f(at.uShare, b ? share : 0);
    this.quad("plate", x, y, side, side, 1, 0.5, 0.5);
  }
  veil(w: number, h: number, down: boolean, amount: number) {
    this.gl.uniform4f(this.at.uTurn, down ? 0 : 1, down ? 1 : 0, 0, 0);
    this.gl.uniform3fv(this.at.uInk, SHADES[down ? "down" : "across"]);
    this.quad("veil", 0, 0, w, h, amount);
  }
  disc(x: number, y: number, r: number, alpha: number) { this.gl.uniform3fv(this.at.uInk, ink(MARIGOLD)); this.quad("disc", x, y, 2 * r + 2 / this.ratio, 2 * r + 2 / this.ratio, alpha, 0.5, 0.5); }
  petal(x: number, y: number, r: number, angle: number, k: number, colour: string) {
    const u = (r / 50) * k;
    this.bind(0, this.petals.texture!);
    this.gl.uniform3fv(this.at.uInk, ink(colour));
    this.quad("petal", x, y, PETAL.w * u, PETAL.h * u, 1, (50 - PETAL.left) / PETAL.w, (50 - PETAL.top) / PETAL.h, rad(angle));
  }
  dispose() { cancelAnimationFrame(this.raf); for (const q of this.queue) q.b.close(); this.queue = []; for (const t of this.all) this.gl.deleteTexture(t); this.gl.deleteProgram(this.program); }
}

// ---- a plain canvas -------------------------------------------------------------------------------------------------------
class Pen implements Painter {
  private spare = document.createElement("canvas"); private petals = new Path2D(MARK);
  constructor(private canvas: HTMLCanvasElement, private g: CanvasRenderingContext2D) {}
  take(b: ImageBitmap, ready: (p: Pic) => void) { ready({ wide: b.width, bitmap: b }); }
  drop(p: Pic) { p.bitmap?.close(); }
  begin(w: number, h: number, ratio: number) {
    const { g, canvas } = this, W = Math.round(w * ratio), H = Math.round(h * ratio);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.imageSmoothingQuality = "medium";
    g.fillStyle = MARIGOLD;
    g.fillRect(0, 0, w, h);
  }
  picture(p: Pic, left: number, top: number, w: number, h: number, alpha: number) { this.g.globalAlpha = alpha; this.g.drawImage(p.bitmap!, left, top, w, h); this.g.globalAlpha = 1; }
  plate(a: Pic, turnA: number, b: Pic | null, turnB: number, share: number, x: number, y: number, side: number) {
    // Mixed on a sheet of its own that keeps its size: making a new one for every frame is what costs.
    const c = this.spare, q = c.getContext("2d")!, n = Math.min(1100, Math.max(a.wide, 640));
    if (c.width < n) c.width = c.height = n; else { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); }
    const s = c.width, put = (p: Pic, turn: number, alpha: number, how: GlobalCompositeOperation) => {
      q.setTransform(1, 0, 0, 1, s / 2, s / 2);
      q.rotate(rad(turn));
      q.globalAlpha = alpha;
      q.globalCompositeOperation = how;
      q.drawImage(p.bitmap!, -s / 2, -s / 2, s, s);
    }, k = b ? share : 0;
    if (k < 1) put(a, turnA, 1 - k, "source-over");
    if (b && k > 0) put(b, turnB, k, "lighter");
    q.globalAlpha = 1;
    q.globalCompositeOperation = "source-over";
    this.g.drawImage(c, x - side / 2, y - side / 2, side, side);
  }
  veil(w: number, h: number, down: boolean, amount: number) {
    const [a, b, at] = SHADES[down ? "down" : "across"], v = this.g.createLinearGradient(0, 0, down ? 0 : w, down ? h : 0);
    v.addColorStop(0, `rgb(31 14 50 / ${a * amount})`); v.addColorStop(at, `rgb(31 14 50 / ${b * amount})`); v.addColorStop(1, "rgb(31 14 50 / 0)");
    this.g.fillStyle = v;
    this.g.fillRect(0, 0, w, h);
  }
  disc(x: number, y: number, r: number, alpha: number) { const { g } = this; g.globalAlpha = alpha; g.fillStyle = MARIGOLD; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  petal(x: number, y: number, r: number, angle: number, k: number, colour: string) {
    const { g } = this;
    g.save();
    g.translate(x, y);
    g.rotate(rad(angle));
    g.scale((r / 50) * k, (r / 50) * k);
    g.translate(-50, -50);
    g.fillStyle = colour;
    g.fill(this.petals);
    g.restore();
  }
  dispose() {}
}

/** A computer without a graphics chip may still play one, in its processor, dot by dot. */
const PRETENDS = /swiftshader|llvmpipe|softpipe|software|basic render/i;
function pretends(gl: WebGL2RenderingContext): boolean {
  const named = gl.getExtension("WEBGL_debug_renderer_info");
  return PRETENDS.test(String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** The chip where there is one and it's a real one. Where it's only played, the pen is quicker. */
export function painterFor(canvas: HTMLCanvasElement): Painter | null {
  try {
    // See-through, though every dot of it is filled: Chrome leaves a black band in one that says it isn't, once the header lies over it.
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true });
    if (gl && !pretends(gl)) { canvas.dataset.by = "chip"; return new Chip(canvas, gl); }
    if (gl) { const fresh = canvas.cloneNode() as HTMLCanvasElement; canvas.replaceWith(fresh); canvas = fresh; }      // one that has been the chip's can't be drawn on with the pen
  } catch { return null; }                                                  // the chip has it and can't draw: the still pictures stay
  const g = canvas.getContext("2d", { alpha: false });
  canvas.dataset.by = "pen";
  if (!g) return null;
  // A sheet that isn't see-through is black until something is drawn on it, and the words already stand over this one.
  g.fillStyle = MARIGOLD;
  g.fillRect(0, 0, canvas.width, canvas.height);
  return new Pen(canvas, g);
}

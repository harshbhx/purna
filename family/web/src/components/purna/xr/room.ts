// The evening room, for anyone who'd rather not see their own. The headset paints a plain one by itself first (evening.ts), and
// it comes up slowly out of the dark. When the real picture has arrived (models.ts, ROOM), it takes over just as slowly: the
// same walls and the same two lamps, with everything in them. On a slow line, or without it, the plain one stays.
//
// A picture all round is usually hung on a ball far away, and then a floor a metre down looks twenty metres deep, because that's
// what the two eyes say. This one hangs on a cast of the room: walls, floor and furniture at their true distance. Every point of
// it shows what lay in that direction from where the eyes were when the picture was made. The garden is kept apart from the
// rest, so it moves behind the window's bars when the head moves. Made by design/blender/room/room.py.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoBlending, NoColorSpace, OrthographicCamera, RawShaderMaterial, Scene, Texture,
  Vector3, WebGLCubeRenderTarget, type Matrix3, type Object3D, type WebGLRenderer,
} from "three";
import { VS as FULL } from "@/lib/gl";
import { smooth } from "./ease";
import { EVENING, SIDES, WALLS } from "./evening";

const VS = `precision highp float; uniform mat4 projectionMatrix, modelViewMatrix; in vec3 position; out vec3 vP, vE;
void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vP = position; vE = transpose(mat3(modelViewMatrix)) * p.xyz; gl_Position = projectionMatrix * p; }`;
/** vP: from the middle of the room, which is where the picture was made. vE: from this eye, for what's outside. uAhead: how much
 *  the way ahead is squeezed, to give it more of the picture. The colours are kept as square roots (more steps for the dark), and
 *  a little noise, finer than a step of the display, keeps wide dark walls from showing rings. */
const FS = `precision highp float; precision highp samplerCube; in vec3 vP, vE; out vec4 o;
uniform samplerCube uSketch, uRoom; uniform sampler2D uGarden; uniform vec3 uOut; uniform float uAhead, uSeen, uReal;
void main(){
  vec3 d = vec3(vP.xy, vP.z < 0. ? vP.z * uAhead : vP.z), c = vec3(0.);
  if (uReal > 0.) {
    vec4 r = texture(uRoom, d); c = r.rgb * r.rgb;
    if (r.a < 0.995 && vE.z < 0.) { vec2 g = vE.xy / -vE.z; vec3 e = textureLod(uGarden, vec2(g.x / uOut.x * 0.5 + 0.5, (uOut.z - g.y) / (uOut.z - uOut.y)), 0.).rgb; c += (1. - r.a) * e * e; }
  }
  if (uReal < 1.) c = mix(texture(uSketch, d).rgb, c, uReal);
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  o = vec4(mix(vec3(0.030, 0.018, 0.036), c, uSeen) + (n - 0.5) / 255., 1.);
}`;
/** Lays a strip of the picture where it belongs on a side of the cube. */
const LAY = [FULL.replace("#version 300 es\n", ""), "precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uStrip; void main(){ o = texture(uStrip, vUv); }"];

/** The painted room's sides, and how many rows of the picture go to the graphics card at a time (points): all of it at once would
 *  hold up a frame, and in a headset that's felt. */
const SKETCH = 512, ROWS = 320, SIDE = 1280, AHEAD = 0.75;

interface Cast { ahead: number; out: Vector3; shape: BufferGeometry }
/** The cast, as room.py writes it: how the picture is to be read, then points in millimetres and the triangles between them. */
export function readCast(b: ArrayBuffer): Cast {
  const [ahead, x, lo, hi] = new Float32Array(b, 0, 4), [points, corners] = new Uint32Array(b, 16, 2), shape = new BufferGeometry(), at = 24 + points * 6 + (points % 2) * 2;
  shape.setAttribute("position", new BufferAttribute(Float32Array.from(new Int16Array(b, 24, points * 3), (v) => v / 1000), 3));
  shape.setIndex(new BufferAttribute(new Uint16Array(b, at, corners), 1));
  return { ahead, out: new Vector3(x, lo, hi), shape };
}
const got = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
const PLAIN: ImageBitmapOptions = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
/** AVIF where the browser can read it, WebP where it can't. */
async function picture(url: string): Promise<ImageBitmap> {
  try { return await createImageBitmap(await (await got(`${url}.avif`)).blob(), PLAIN); } catch { return createImageBitmap(await (await got(`${url}.webp`)).blob(), PLAIN); }
}

export class Room {
  private mesh: Mesh<BufferGeometry, RawShaderMaterial>;
  private quad = { scene: new Scene(), camera: new OrthographicCamera(), mesh: new Mesh(new BufferGeometry()) };
  /** What's still to be drawn, one thing for each frame. */
  private jobs: (() => void)[] = [];
  private bin: { dispose: () => void }[] = [];
  /** How far the sketch has come up, and the picture over it; -1 before there is any. */
  private came = -1; private real = -1; private gone = false;
  private sketched: WebGLCubeRenderTarget | null = null;

  constructor(scene: Object3D, private renderer: WebGLRenderer, private url: string | null) {
    const { x, floor, top, ahead, behind } = WALLS, box = new BoxGeometry(2 * x, top - floor, ahead + behind).translate(0, (top + floor) / 2, (behind - ahead) / 2);
    this.mesh = new Mesh<BufferGeometry, RawShaderMaterial>(box, new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, side: DoubleSide,
      uniforms: { uSketch: { value: null }, uRoom: { value: null }, uGarden: { value: null }, uOut: { value: new Vector3(1, -1, 1) }, uAhead: { value: AHEAD }, uSeen: { value: 0 }, uReal: { value: 0 } },
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;                   // after everything solid, so nothing is drawn twice
    this.mesh.visible = false;
    scene.add(this.mesh);
    const g = this.keep(this.quad.mesh.geometry);
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
    g.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    this.quad.mesh.frustumCulled = false;
    this.quad.scene.add(this.quad.mesh);
    this.begin();
  }
  private begin() { this.sketch(); if (this.url) void this.fetch(this.url).catch(() => {}); }
  /** The graphics were taken away and are back: it comes up out of the dark once more. */
  again() { this.jobs = []; this.came = this.real = -1; this.mesh.visible = false; this.begin(); }
  private keep<T extends { dispose: () => void }>(x: T): T { this.bin.push(x); return x; }
  /** Six sides to draw on. Smaller copies are made once, when the last of them is there. */
  private cube(size: number): WebGLCubeRenderTarget {
    const c = this.keep(new WebGLCubeRenderTarget(size, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false }));
    c.texture.mipmapsAutoUpdate = false;
    return c;
  }
  private draw(paint: RawShaderMaterial, into: WebGLCubeRenderTarget, side: number, y = 0, rows = into.height) {
    const { renderer: r, quad } = this, xr = r.xr.enabled, was = r.getRenderTarget(), clear = r.autoClear;
    quad.mesh.material = paint;
    into.viewport.set(0, y, into.width, rows);
    r.xr.enabled = r.autoClear = false;
    r.setRenderTarget(into, side);
    r.render(quad.scene, quad.camera);
    r.setRenderTarget(was);
    r.xr.enabled = xr;
    r.autoClear = clear;
  }
  private paint([vertexShader, fragmentShader]: string[], uniforms: RawShaderMaterial["uniforms"]) {
    return this.keep(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending }));
  }

  private sketch() {
    const into = this.sketched = this.cube(SKETCH), u = { uSide: { value: SIDES[0] as Matrix3 }, uAhead: { value: AHEAD } }, paint = this.paint(EVENING, u);
    SIDES.forEach((m, i) => this.jobs.push(() => {
      u.uSide.value = m;
      into.texture.mipmapsAutoUpdate = i === 5;
      this.draw(paint, into, i);
      if (i === 5) { this.mesh.material.uniforms.uSketch.value = into.texture; this.came = 0; }
    }));
  }
  private async fetch(url: string) {
    const [bytes, whole] = await Promise.all([got(`${url}.bin`).then((r) => r.arrayBuffer()), picture(url)]), cast = readCast(bytes), strips: ImageBitmap[] = [];
    for (let y = 0; y < SIDE * 6; y += ROWS) strips.push(await createImageBitmap(whole, 0, y, SIDE, ROWS, PLAIN));
    const garden = await createImageBitmap(whole, 0, SIDE * 6, SIDE, whole.height - SIDE * 6, PLAIN), u = this.mesh.material.uniforms;
    whole.close();
    if (this.gone) return;
    const into = this.cube(SIDE), strip = { uStrip: { value: null as Texture | null } }, lay = this.paint(LAY, strip), flat = (b: ImageBitmap) => Object.assign(new Texture(b as unknown as HTMLImageElement), { flipY: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter, colorSpace: NoColorSpace });
    strips.forEach((b, i) => this.jobs.push(() => {
      const t = flat(b), last = i === strips.length - 1;
      t.needsUpdate = true;
      strip.uStrip.value = t;
      into.texture.mipmapsAutoUpdate = last;
      this.draw(lay, into, Math.floor((i * ROWS) / SIDE), (i * ROWS) % SIDE, ROWS);
      t.dispose();
      b.close();
    }));
    this.jobs.push(() => {
      const t = this.keep(flat(garden));
      t.needsUpdate = true;
      this.renderer.initTexture(t);
      Object.assign(u.uGarden, { value: t });
      u.uRoom.value = into.texture;
      u.uOut.value = cast.out;
      this.mesh.geometry.dispose();
      this.mesh.geometry = cast.shape;
      this.real = 0;
    });
  }
  /** Puts it round the person, turned the way the table faces. It never moves again unless the table does. */
  place(at: Vector3, yaw: number) { this.mesh.position.copy(at); this.mesh.rotation.y = yaw; }
  update(dt: number) {
    this.jobs.shift()?.();
    if (this.came < 0) return;
    const u = this.mesh.material.uniforms;
    this.came = Math.min(1, this.came + dt / 2.6);
    if (this.real >= 0 && this.real < 1) this.real = Math.min(1, this.real + dt / 3.2);
    // Once the picture has taken over nobody sees the sketch again.
    if (this.real === 1 && this.sketched) { this.sketched.dispose(); this.sketched = null; u.uSketch.value = null; }
    this.mesh.visible = true;
    u.uSeen.value = smooth(this.came);
    u.uReal.value = smooth(Math.max(0, this.real));
  }
  dispose() { this.gone = true; this.jobs = []; for (const x of this.bin) x.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

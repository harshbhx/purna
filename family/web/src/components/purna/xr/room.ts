// The evening room, for anyone who'd rather not see their own: a dim picture all round, far enough away that nothing in it
// seems to move. It comes up slowly out of the dark. It's a photo of a rendered room where there is one (models.ts, ROOM);
// otherwise the headset paints one for itself, once (evening.ts).
import {
  BackSide, BufferAttribute, BufferGeometry, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, RawShaderMaterial, RepeatWrapping, Scene,
  SphereGeometry, Texture, WebGLRenderTarget, type Object3D, type Vector3, type WebGLRenderer,
} from "three";
import { smooth } from "./ease";
import { EVENING } from "./evening";

const VS = `precision highp float; uniform mat4 projectionMatrix, modelViewMatrix; in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`;
/** A little noise, finer than a step of the display: wide dark gradients would show as rings without it. */
const FS = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uRoom; uniform float uSeen;
void main(){
  vec3 c = texture(uRoom, vec2(1. - vUv.x, vUv.y)).rgb; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  o = vec4(mix(vec3(0.030, 0.018, 0.036), c, uSeen) + (n - 0.5) / 255., 1.);
}`;

export class Room {
  private mesh: Mesh<SphereGeometry, RawShaderMaterial>;
  private came = -1;
  private picture: { dispose: () => void } | null = null;
  constructor(scene: Object3D, renderer: WebGLRenderer, url: string | null) {
    this.mesh = new Mesh(new SphereGeometry(20, 48, 24), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uRoom: { value: null }, uSeen: { value: 0 } }, side: BackSide, depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;                   // after everything solid, so nothing is drawn twice
    this.mesh.visible = false;
    scene.add(this.mesh);
    if (url) this.fetch(url).catch(() => this.paint(renderer)); else this.paint(renderer);
  }
  private hang(t: Texture, from: { dispose: () => void } = t) { this.picture = from; this.mesh.material.uniforms.uRoom.value = t; this.came = 0; }

  private paint(renderer: WebGLRenderer) {
    const into = new WebGLRenderTarget(2048, 1024, { colorSpace: NoColorSpace, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, depthBuffer: false });
    const g = new BufferGeometry(), m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: EVENING[0], fragmentShader: EVENING[1], depthTest: false, depthWrite: false }), quad = new Mesh(g, m), scene = new Scene();
    g.setAttribute("p", new BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2));
    g.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    quad.frustumCulled = false;
    scene.add(quad);
    const xr = renderer.xr.enabled, was = renderer.getRenderTarget();
    renderer.xr.enabled = false;
    renderer.setRenderTarget(into);
    renderer.render(scene, new OrthographicCamera());
    renderer.setRenderTarget(was);
    renderer.xr.enabled = xr;
    g.dispose();
    m.dispose();
    this.hang(into.texture, into);
  }
  private async fetch(url: string) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status}`);
    const image = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", colorSpaceConversion: "none" });
    const t = Object.assign(new Texture(image as unknown as HTMLImageElement), { flipY: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, colorSpace: NoColorSpace });
    t.needsUpdate = true;
    this.hang(t);
  }
  /** Puts it round the person, turned the way the table faces. It never moves again unless the table does. */
  place(at: Vector3, yaw: number) { this.mesh.position.copy(at); this.mesh.rotation.y = yaw; }
  update(dt: number) {
    if (this.came < 0) return;
    this.came = Math.min(1, this.came + dt / 2.6);
    this.mesh.visible = true;
    this.mesh.material.uniforms.uSeen.value = smooth(this.came);
  }
  dispose() { this.picture?.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

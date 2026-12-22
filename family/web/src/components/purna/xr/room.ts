// The evening room, for anyone who'd rather not see their own: a dim picture all round, far enough away that nothing in it
// seems to move. It comes up slowly out of the dark. Without the picture, it stays dark, and the table is all there is.
import { BackSide, GLSL3, LinearFilter, LinearMipmapLinearFilter, Mesh, RawShaderMaterial, SphereGeometry, SRGBColorSpace, Texture, type Object3D, type Vector3 } from "three";
import { smooth } from "./ease";

const VS = `precision highp float; uniform mat4 projectionMatrix, modelViewMatrix; in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`;
const FS = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uRoom; uniform float uSeen;
void main(){ vec3 c = texture(uRoom, vec2(1. - vUv.x, vUv.y)).rgb; o = vec4(mix(vec3(0.030, 0.018, 0.036), c, uSeen), 1.); }`;

export class Room {
  private mesh: Mesh<SphereGeometry, RawShaderMaterial>;
  private came = -1;
  private texture = new Texture();
  constructor(scene: Object3D, url: string | null) {
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(new SphereGeometry(20, 48, 24), new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uRoom: { value: this.texture }, uSeen: { value: 0 } }, side: BackSide, depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;                   // after everything solid, so nothing is drawn twice
    this.mesh.visible = false;
    scene.add(this.mesh);
    if (url) void this.fetch(url);
  }
  private async fetch(url: string) {
    try {
      const r = await fetch(url);
      if (!r.ok) return;
      const image = await createImageBitmap(await r.blob(), { imageOrientation: "flipY", colorSpaceConversion: "none" });
      Object.assign(this.texture, { image, flipY: false, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, colorSpace: "" });
      this.texture.needsUpdate = true;
      this.came = 0;
    } catch { /* dark is fine */ }
  }
  /** Puts it round the person, turned the way the table faces. It never moves again unless the table does. */
  place(at: Vector3, yaw: number) { this.mesh.position.copy(at); this.mesh.rotation.y = yaw; }
  update(dt: number) {
    if (this.came < 0) return;
    this.came = Math.min(1, this.came + dt / 2.6);
    this.mesh.visible = true;
    this.mesh.material.uniforms.uSeen.value = smooth(this.came);
  }
  dispose() { this.texture.dispose(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

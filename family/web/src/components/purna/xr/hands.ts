// The person's hands in the evening room, where they can't see their own: a soft lilac glove, made of one capsule for each
// bone and drawn all at once. With a controller in the hand, a small grip instead. Nothing for a pinch that comes with the eyes:
// that headset shows them their own hands.
import type { Input } from "./pointing";
import { CapsuleGeometry, DynamicDrawUsage, GLSL3, InstancedMesh, Matrix4, Quaternion, RawShaderMaterial, Vector3, type Group, type Object3D, type WebGLRenderer } from "three";

/** Each finger from the wrist to its tip, by the joints WebXR names. */
const FINGERS = ["thumb", "index-finger", "middle-finger", "ring-finger", "pinky-finger"].map((f) => ["wrist", `${f}-metacarpal`, `${f}-phalanx-proximal`, ...(f === "thumb" ? [] : [`${f}-phalanx-intermediate`]), `${f}-phalanx-distal`, `${f}-tip`]);
const BONES = FINGERS.flatMap((f) => f.slice(1).map((to, i) => [f[i], to] as const));
type Joint = Group & { jointRadius?: number };

const VS = `precision highp float;
uniform mat4 projectionMatrix, modelViewMatrix; in vec3 position; in vec3 normal; in mat4 instanceMatrix; out vec3 vN; out vec3 vE;
void main(){
  // The middle of a capsule stretches and its round ends don't: x and z carry the radius, y the length.
  float r = length(instanceMatrix[0].xyz), l = length(instanceMatrix[1].xyz); vec3 y = l > 0. ? instanceMatrix[1].xyz / l : vec3(0., 1., 0.);
  float end = sign(position.y) * min(abs(position.y), 0.5), cap = position.y - end;
  vec3 p = instanceMatrix[3].xyz + instanceMatrix[0].xyz * position.x + instanceMatrix[2].xyz * position.z + y * (end * l + cap * r);
  vN = mat3(modelViewMatrix) * (instanceMatrix[0].xyz * normal.x + instanceMatrix[2].xyz * normal.z + y * r * normal.y); vec4 e = modelViewMatrix * vec4(p, 1.); vE = -e.xyz;
  gl_Position = projectionMatrix * e;
}`;
const FS = `precision highp float;
in vec3 vN; in vec3 vE; out vec4 o;
void main(){
  vec3 n = normalize(vN), v = normalize(vE); float rim = pow(1. - max(dot(n, v), 0.), 2.2), up = n.y * 0.5 + 0.5;
  o = vec4(mix(vec3(0.150, 0.082, 0.225), vec3(0.330, 0.215, 0.450), up) + vec3(0.62, 0.50, 0.80) * rim * 0.55, 1.);
}`;

export class Hands {
  private mesh: InstancedMesh;
  private grips: Group[];
  private m = new Matrix4(); private q = new Quaternion(); private a = new Vector3(); private b = new Vector3(); private d = new Vector3(); private s = new Vector3();
  private up = new Vector3(0, 1, 0);

  constructor(renderer: WebGLRenderer, scene: Object3D, private inputs: Input[]) {
    const g = new CapsuleGeometry(1, 1, 5, 12);
    this.mesh = new InstancedMesh(g, new RawShaderMaterial({ name: "hands", glslVersion: GLSL3, vertexShader: VS, fragmentShader: FS }), BONES.length * 2 + 2);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
    this.grips = inputs.map((_, i) => { const c = renderer.xr.getControllerGrip(i); scene.add(c); return c; });
  }
  update() {
    let n = 0;
    const room = this.mesh.instanceMatrix.count;
    for (let h = 0; h < this.inputs.length; h++) {
      const { source, hand } = this.inputs[h], j = source?.hand ? (hand.joints as Record<string, Joint> | undefined) : undefined;
      if (j?.["wrist"]?.visible) for (let k = 0; k < BONES.length && n < room; k++) {
        const from = j[BONES[k][0]], to = j[BONES[k][1]];
        if (!from?.visible || !to?.visible) continue;
        const r = Math.min(from.jointRadius || 0.008, BONES[k][0] === "wrist" ? 0.013 : 0.02, (to.jointRadius || 0.008) * 1.25);
        this.bone(n++, from.position, to.position, r);
      } else if (source && !source.hand && source.targetRayMode === "tracked-pointer" && this.grips[h].visible && n < room) {
        this.a.set(0, 0, 0.05).applyMatrix4(this.grips[h].matrix);
        this.b.set(0, 0, -0.045).applyMatrix4(this.grips[h].matrix);
        this.bone(n++, this.a, this.b, 0.017);
      }
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  private bone(i: number, a: Vector3, b: Vector3, r: number) {
    this.d.subVectors(b, a);
    const l = Math.max(1e-4, this.d.length());
    this.q.setFromUnitVectors(this.up, this.d.divideScalar(l));
    this.mesh.setMatrixAt(i, this.m.compose(this.s.addVectors(a, b).multiplyScalar(0.5), this.q, this.d.set(r, l, r)));
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as RawShaderMaterial).dispose(); this.mesh.dispose(); }
}

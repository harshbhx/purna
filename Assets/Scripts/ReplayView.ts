// ReplayView: after the task, a glowing thread draws the order the diyas were lit (0.4 s per segment),
// the missed whole diyas pulse (handled by DiyaView), and then the attention map fades in: 14 warm strips
// across the table, brighter where the head pointed longest (docs/02-DESIGN.md §5, design brief).
// Everything is a slow ease: nothing pulses or flashes faster than the 3 Hz limit.

const THREAD = new vec3(1, 0.824, 0.478); // thread #FFD27A
const FLAME = new vec3(1, 0.725, 0.22); // flame #FFB938, used for the attention strips
const SEGMENT_S = 0.4; // seconds per thread segment
const ATTENTION_FADE_S = 1.2; // the attention map fades in over this long
const STRIP_COUNT = 14;
const STRIP_WIDTH_CM = 5;
const TABLE_WIDTH_CM = STRIP_COUNT * STRIP_WIDTH_CM; // 70
const TABLE_DEPTH_CM = 45;
const THREAD_Y = 0.35; // thread floats just above the strips
const STRIP_Y = 0.12;
const STRIP_BASE = 0.05; // opacity = 0.05 + 0.4 * value / max
const STRIP_SPAN = 0.4;
const ATTENTION_DIM = 0.55; // the map stays, dimmer, under the report card

export interface ReplayPoint {
  id: number;
  x: number;
  u: number;
}

type Phase = "idle" | "thread" | "attention" | "done";

export class ReplayView {
  private root: SceneObject;
  private parent: SceneObject;
  private box: RenderMesh;
  private material: Material;
  private segments: { obj: SceneObject; mat: Material; len: number; dx: number; dz: number; x0: number; z0: number }[] = [];
  private strips: { obj: SceneObject; mat: Material; target: number }[] = [];
  private phase: Phase = "idle";
  private t = 0;
  private points: ReplayPoint[] = [];
  private attention: number[] = [];
  private fade = 0;
  private dimmed = false;

  constructor(parent: SceneObject, box: RenderMesh, material: Material) {
    this.parent = parent;
    this.box = box;
    this.material = material;
    this.root = global.scene.createSceneObject("Replay");
    this.root.setParent(parent);
  }

  /** Start (or restart) the replay: thread through `points` in order, then the attention map. */
  play(points: ReplayPoint[], attention: number[]) {
    this.clear();
    this.points = points.slice();
    this.attention = attention.slice();
    this.t = 0;
    this.fade = 0;
    this.dimmed = false;
    // One thin box per segment; it grows from its start point to its end over SEGMENT_S.
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.u - a.u;
      const len = Math.sqrt(dx * dx + dz * dz);
      const obj = global.scene.createSceneObject("Thread " + i);
      obj.setParent(this.root);
      const v = obj.createComponent("Component.RenderMeshVisual");
      v.mesh = this.box;
      const mat = this.material.clone();
      mat.mainPass.blendMode = BlendMode.Normal;
      mat.mainPass.depthWrite = false;
      mat.mainPass.baseColor = new vec4(THREAD.x, THREAD.y, THREAD.z, 0.9);
      v.mainMaterial = mat;
      obj.enabled = false;
      this.segments.push({ obj, mat, len, dx, dz, x0: a.x, z0: a.u });
    }
    // Attention strips, left edge first (engine.attention()[0] is the leftmost 5 cm).
    const max = Math.max(0.000001, Math.max.apply(null, attention.length ? attention : [0]));
    for (let i = 0; i < STRIP_COUNT; i++) {
      const value = attention[i] !== undefined ? attention[i] : 0;
      const obj = global.scene.createSceneObject("Attention " + i);
      obj.setParent(this.root);
      const v = obj.createComponent("Component.RenderMeshVisual");
      v.mesh = this.box;
      const mat = this.material.clone();
      mat.mainPass.blendMode = BlendMode.Normal;
      mat.mainPass.depthWrite = false;
      mat.mainPass.baseColor = new vec4(FLAME.x, FLAME.y, FLAME.z, 0);
      v.mainMaterial = mat;
      const cx = -TABLE_WIDTH_CM / 2 + STRIP_WIDTH_CM / 2 + i * STRIP_WIDTH_CM;
      obj.getTransform().setLocalPosition(new vec3(cx, STRIP_Y, 0));
      obj.getTransform().setLocalScale(new vec3(STRIP_WIDTH_CM - 0.2, 0.1, TABLE_DEPTH_CM));
      this.strips.push({ obj, mat, target: STRIP_BASE + STRIP_SPAN * (value / max) });
    }
    this.phase = this.segments.length > 0 ? "thread" : "attention";
  }

  clear() {
    for (const s of this.segments) s.obj.destroy();
    for (const s of this.strips) s.obj.destroy();
    this.segments = [];
    this.strips = [];
    this.phase = "idle";
  }

  /** The attention map dims and stays under the report card. */
  dim() {
    this.dimmed = true;
  }

  update(dt: number) {
    if (this.phase === "idle" || this.phase === "done") {
      this.fadeStrips(dt);
      return;
    }
    if (this.phase === "thread") {
      this.t += dt;
      const total = this.segments.length;
      for (let i = 0; i < total; i++) {
        const s = this.segments[i];
        const p = Math.max(0, Math.min(1, (this.t - i * SEGMENT_S) / SEGMENT_S));
        if (p <= 0) continue;
        s.obj.enabled = true;
        const eased = p * p * (3 - 2 * p);
        const len = Math.max(0.01, s.len * eased);
        const ux = s.len > 0 ? s.dx / s.len : 1;
        const uz = s.len > 0 ? s.dz / s.len : 0;
        const tr = s.obj.getTransform();
        tr.setLocalPosition(new vec3(s.x0 + (ux * len) / 2, THREAD_Y, s.z0 + (uz * len) / 2));
        tr.setLocalScale(new vec3(len, 0.22, 0.55)); // a fine glowing thread, not a bar
        tr.setLocalRotation(quat.angleAxis(Math.atan2(-uz, ux), vec3.up()));
      }
      if (this.t >= total * SEGMENT_S) this.phase = "attention";
    } else if (this.phase === "attention") {
      this.fade += dt / ATTENTION_FADE_S;
      if (this.fade >= 1) {
        this.fade = 1;
        this.phase = "done";
      }
    }
    this.fadeStrips(dt);
  }

  private fadeStrips(dt: number) {
    const k = this.phase === "attention" || this.phase === "done" ? this.fade : 0;
    const smooth = k * k * (3 - 2 * k);
    const dim = this.dimmed ? ATTENTION_DIM : 1;
    for (const s of this.strips) {
      s.mat.mainPass.baseColor = new vec4(FLAME.x, FLAME.y, FLAME.z, s.target * smooth * dim);
    }
  }

  // ---- for tests ----
  segmentsDrawn(): number {
    return this.segments.filter((s) => s.obj.enabled).length;
  }

  totalSegments(): number {
    return this.segments.length;
  }

  threadIds(): number[] {
    return this.points.map((p) => p.id);
  }

  stripCount(): number {
    return this.strips.length;
  }

  /** The strongest strip opacity right now (0 until the map starts fading in). */
  attentionOpacity(): number {
    let m = 0;
    for (const s of this.strips) {
      const a = s.mat.mainPass.baseColor.w;
      if (a > m) m = a;
    }
    return m;
  }

  /** Target opacities of the strips, left to right (for checking against the engine's attention numbers). */
  stripTargets(): number[] {
    return this.strips.map((s) => s.target);
  }

  isDone(): boolean {
    return this.phase === "done";
  }

  isPlaying(): boolean {
    return this.phase === "thread" || this.phase === "attention";
  }
}

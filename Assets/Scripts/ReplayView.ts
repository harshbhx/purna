// After a round, a line of light draws the order things were found in (0.4 s from one to the next), the whole ones nobody found glow
// slowly (ThingView does that), and then light fills the table where the head pointed, brighter where it pointed longest
// (docs/02-DESIGN.md section 5). Everything is a slow ease: nothing changes faster than three times a second.

import { CALM, MARIGOLD, THREAD, smooth } from "./Brand";
import { draw, mesh, moveTo, ownPaint, sizeTo, tint, toMesh } from "./Meshes";
import { TABLE_D, TABLE_W } from "./Place";
import { lightMap, pool, thread } from "./Shapes";

const SEGMENT_S = 0.4; // seconds from one to the next
const MAP_S = 1.2; // the light where they looked comes in over this long
const THREAD_CM = 3.2; // from one side of the line's glow to the other
const BASE = 0.05, SPAN = 0.45; // how strong the light is where they never looked, and how much more where they looked longest
const DIM = 0.35; // the light stays, dimmer, while the question is asked

export interface ReplayPoint { id: number; x: number; u: number }
type Phase = "idle" | "thread" | "attention" | "done";
interface Segment { obj: SceneObject; from: ReplayPoint; dx: number; dz: number; len: number }

export class ReplayView {
  private root: SceneObject;
  private segments: Segment[] = [];
  private points: ReplayPoint[] = [];
  private strengths: number[] = [];
  private line: Material;
  private map: { obj: SceneObject; paint: Material } | null = null;
  private spark: { obj: SceneObject; paint: Material } | null = null;
  private phase: Phase = "idle";
  private t = 0;
  private fade = 0;
  private dimmed = 1;
  private dimTo = 1;
  private left = 1; // 1 is all there, 0 is gone
  private leaving = false;

  constructor(parent: SceneObject, private base: Material, private still = false) {
    this.root = global.scene.createSceneObject("Replay");
    this.root.setParent(parent);
    this.line = ownPaint(base, THREAD, 1, false);
  }

  /** The line through `points` in order, then the light where the head pointed. */
  play(points: ReplayPoint[], attention: number[]) {
    this.clear();
    this.points = points.slice();
    this.t = 0;
    this.fade = 0;
    this.dimmed = 1;
    this.dimTo = 1;
    this.left = 1;
    this.leaving = false;
    tint(this.line, THREAD, 1);
    for (let i = 0; i + 1 < points.length; i++) {
      const a = points[i], b = points[i + 1], dx = b.x - a.x, dz = b.u - a.u, len = Math.max(0.01, Math.sqrt(dx * dx + dz * dz));
      const d = draw(this.root, "Thread " + i, mesh("thread", thread), this.line, 6), tr = d.obj.getTransform();
      tr.setLocalPosition(new vec3(a.x, 0.35, a.u));
      tr.setLocalRotation(quat.angleAxis(Math.atan2(-dz, dx), vec3.up()));
      d.obj.enabled = false;
      this.segments.push({ obj: d.obj, from: a, dx, dz, len });
    }
    // The left edge of the table is first in the list.
    const most = attention.reduce((m, v) => Math.max(m, v), 0) || 1;
    this.strengths = attention.map((v) => BASE + SPAN * (v / most));
    const paint = ownPaint(this.base, MARIGOLD, 0, false), m = draw(this.root, "Where they looked", toMesh(lightMap(this.strengths, TABLE_W, TABLE_D)), paint, 5);
    m.obj.getTransform().setLocalPosition(new vec3(0, 0.12, 0));
    this.map = { obj: m.obj, paint };
    if (this.segments.length && !this.still) {
      const glow = ownPaint(this.base, THREAD, 0, false), s = draw(this.root, "Spark", mesh("pool", () => pool()), glow, 7);
      s.obj.getTransform().setLocalScale(new vec3(3.4, 1, 3.4));
      this.spark = { obj: s.obj, paint: glow };
    }
    this.phase = this.segments.length ? "thread" : "attention";
  }

  private clear() {
    for (const s of this.segments) s.obj.destroy();
    if (this.map) this.map.obj.destroy();
    if (this.spark) this.spark.obj.destroy();
    this.segments = [];
    this.map = null;
    this.spark = null;
    this.phase = "idle";
  }

  /** The light on the table dims and stays. */
  dim() { this.dimTo = DIM; }
  /** The line and the light fade away, to make room for what comes next. */
  leave() { this.leaving = true; }

  update(dt: number) {
    if (this.phase === "idle" || (this.phase === "done" && !this.leaving && Math.abs(this.dimmed - this.dimTo) < 0.002)) return;
    this.dimmed += (this.dimTo - this.dimmed) * Math.min(1, dt / (CALM / 2));
    if (this.leaving) {
      this.left = Math.max(0, this.left - dt / CALM);
      if (this.left === 0) { this.clear(); return; }
    }
    tint(this.line, THREAD, this.left * (0.4 + 0.6 * this.dimmed));
    this.t += dt;
    const all = this.segments.length * SEGMENT_S;
    for (let i = 0; i < this.segments.length; i++) {
      const s = this.segments[i], k = this.still ? (this.t >= (i + 1) * SEGMENT_S ? 1 : 0) : smooth((this.t - i * SEGMENT_S) / SEGMENT_S);
      s.obj.enabled = k > 0;
      sizeTo(s.obj, Math.max(0.01, s.len * k), 1, THREAD_CM);
      // A small light runs along the end of the line, for the eyes to follow.
      if (this.spark && k > 0 && k < 1) moveTo(this.spark.obj, s.from.x + s.dx * k, 0.4, s.from.u + s.dz * k);
    }
    if (this.spark) tint(this.spark.paint, THREAD, 0.9 * smooth(this.t / 0.2) * (1 - smooth((this.t - all) / CALM)));
    if (this.phase === "thread" && this.t >= all) this.phase = "attention";
    else if (this.phase === "attention") {
      this.fade = Math.min(1, this.fade + dt / MAP_S);
      if (this.fade >= 1) this.phase = "done";
    }
    if (this.map) tint(this.map.paint, MARIGOLD, smooth(this.fade) * this.dimmed * this.left);
  }

  // ---- for the tests ----
  segmentsDrawn(): number { return this.segments.filter((s) => s.obj.enabled).length; }
  totalSegments(): number { return this.segments.length; }
  threadIds(): number[] { return this.points.map((p) => p.id); }
  stripCount(): number { return this.map ? this.strengths.length : 0; }
  /** The strongest strip's light now. */
  attentionOpacity(): number { return this.map ? this.strengths.reduce((m, v) => Math.max(m, v), 0) * smooth(this.fade) * this.dimmed * this.left : 0; }
  stripTargets(): number[] { return this.strengths.slice(); }
  isPlaying(): boolean { return this.phase === "thread" || this.phase === "attention"; }
  isDone(): boolean { return this.phase === "done"; }
}

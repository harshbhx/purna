// Where the table is. Four corners and Purna's flower lie on the surface somebody looks at, and follow the look until they pinch;
// then the petals open outward and the table stays there for good. Nothing on it can be searched before that.
//
// The real surface comes from the glasses' own depth sensing (World Query). Without it, as in most of the Preview, the table goes
// at the height it has in the scene.

import { CALM, LILAC, MARIGOLD, cm, ease, smooth } from "./Brand";
import { yawFromForward } from "./Core/PurnaTypes";
import { KitAssets } from "./Kit";
import { draw, mesh, ownPaint, tint } from "./Meshes";
import { corners, petal, petalGlow } from "./Shapes";

export const TABLE_W = 70, TABLE_D = 45;
export const NEAREST = 58, FURTHEST = 78; // cm from the eyes to the middle of the table, along the floor

/** The middle of the table and the way it faces (degrees, positive to the left). */
export interface Spot { x: number; y: number; z: number; heading: number }

/** Where the table goes for a look: straight ahead of the person, within reach, on the surface they're looking at. */
export function spotFor(eye: vec3, dir: vec3, surface: vec3 | null, below: number): Spot {
  const heading = yawFromForward(dir.x, dir.z), y = surface ? surface.y : eye.y - below;
  const drop = eye.y - y, down = -dir.y / (Math.sqrt(dir.x * dir.x + dir.z * dir.z) || 1e-6);
  const dx = surface ? surface.x - eye.x : 0, dz = surface ? surface.z - eye.z : 0;
  const reach = surface ? Math.sqrt(dx * dx + dz * dz) : down > 0.2 ? drop / down : FURTHEST;
  const d = Math.max(NEAREST, Math.min(FURTHEST, reach)), h = (heading * Math.PI) / 180;
  return { x: eye.x - Math.sin(h) * d, y, z: eye.z - Math.cos(h) * d, heading };
}

/** Finds a flat, level surface under a look. Quietly does nothing where the glasses (or the Preview) can't. */
export class Surface {
  /** The last level surface under the look, or null. */
  at: vec3 | null = null;
  private session: HitTestSession | null = null;
  constructor() {
    try {
      const world = require("LensStudio:WorldQueryModule") as WorldQueryModule, options = HitTestSessionOptions.create();
      options.filter = true;
      this.session = world.createHitTestSessionWithOptions(options);
      this.session.start();
    } catch (e) {
      this.session = null;
      print("[Purna] no surface finding here, so the table stands at its usual height (" + e + ")");
    }
  }
  look(eye: vec3, dir: vec3) {
    if (!this.session) return;
    try {
      this.session.hitTest(eye, eye.add(dir.uniformScale(250)), (hit) => {
        // Level, below the eyes and not the floor: a table.
        const drop = hit ? eye.y - hit.position.y : 0;
        this.at = hit && hit.normal.y > 0.85 && drop > 15 && drop < 75 ? hit.position : null;
      });
    } catch (e) {
      this.stop();
    }
  }
  stop() {
    if (this.session) try { this.session.stop(); } catch (e) { /* it had stopped already */ }
    this.session = null;
  }
}

/** When each petal opens: the four on the right, a breath, then the four on the left in marigold. */
const PETAL_S = 0.21, BREATH = 0.25;
const opensAt = (k: number) => 0.15 + k * PETAL_S + (k >= 4 ? BREATH : 0);
/** Every petal is open. */
export const BLOOM_S = opensAt(7) + CALM;

/** The corners and Purna's flower, lying on the table. */
export class PlaceMark {
  readonly root: SceneObject;
  private petals: { obj: SceneObject; paint: Material; glow: Material; light: SceneObject; lit: boolean }[] = [];
  private cornerPaint: Material;
  private t = 0;
  private asked = -1; // seconds since somebody was asked for their table
  private opening = -1;
  private filled = 0;
  constructor(parent: SceneObject, private kit: KitAssets) {
    this.root = global.scene.createSceneObject("Place");
    this.root.setParent(parent);
    this.cornerPaint = ownPaint(kit.base, MARIGOLD, 0, false);
    const c = draw(this.root, "Corners", mesh("corners", () => corners(TABLE_W, TABLE_D, 5, 0.7)), this.cornerPaint);
    c.obj.getTransform().setLocalPosition(new vec3(0, 0.1, 0));
    for (let k = 0; k < 8; k++) {
      const lit = k >= 4, colour = lit ? MARIGOLD : LILAC, paint = ownPaint(kit.base, colour, 0, false), glow = ownPaint(kit.base, colour, 0, false), turn = quat.angleAxis((-(k + 0.5) * Math.PI) / 4, vec3.up());
      const l = draw(this.root, "Petal light", mesh("petal glow 8", () => petalGlow(8, 0.3)), glow), p = draw(this.root, "Petal", mesh("mark petal", () => petal(8)), paint, 1);
      l.obj.getTransform().setLocalRotation(turn);
      p.obj.getTransform().setLocalRotation(turn);
      this.petals.push({ obj: p.obj, paint, glow, light: l.obj, lit });
    }
    this.update(0);
  }
  /** Shows how much room it takes: the corners come in with the question. They sit just outside a look straight at the flower, and show when
   *  somebody looks round. */
  ask() { if (this.asked < 0) this.asked = 0; }
  /** The petals open outward one after another, from the right round to the left. */
  open() { if (this.opening < 0) this.opening = 0; }
  get opened(): boolean { return this.opening >= 1; }
  /** While somebody looks and holds, the petals light up one by one. */
  fill(progress: number) { this.filled = progress; }
  update(dt: number) {
    this.t += dt;
    if (this.asked >= 0) this.asked += dt;
    if (this.opening >= 0) this.opening = Math.min(1, this.opening + dt / 0.9);
    const still = this.kit.still, breath = Math.sin((this.t * Math.PI * 2) / 3.2), size = cm(6.4, 80), going = Math.max(0, this.opening), corner = smooth(this.asked / CALM);
    // Once it's all open, one swell of light: it's ready.
    const swell = still ? 0 : 0.35 * Math.sin(Math.PI * Math.max(0, Math.min(1, (this.t - BLOOM_S + 0.15) / 0.9)));
    tint(this.cornerPaint, MARIGOLD, 0.95 * corner * (1 - smooth(going)));
    this.petals.forEach((p, k) => {
      const come = ease((this.t - opensAt(k)) / CALM), o = this.opening < 0 ? 0 : Math.max(0, Math.min(1, this.opening * 1.9 - k * 0.12)), out = ease(o);
      const s = size * (still ? 1 : (1 + 0.045 * breath) * (1 + 1.6 * out)), a = (k + 0.5) * (Math.PI / 4), away = still ? 0 : size * 1.1 * out, held = smooth(this.filled * 8 - k);
      for (const [obj, up] of [[p.obj, 0.12], [p.light, 0.06]] as [SceneObject, number][]) {
        obj.getTransform().setLocalScale(new vec3(s, s, still ? s : s * (0.15 + 0.85 * come)));
        obj.getTransform().setLocalPosition(new vec3(Math.sin(a) * away, up, -Math.cos(a) * away));
      }
      // While it fills, the petals still to come wait dimmer.
      const colour = p.lit || held > 0.5 ? MARIGOLD : LILAC, there = smooth(come) * (1 - smooth(o)) * (this.filled > 0.04 ? 0.35 + 0.65 * held : 1);
      tint(p.paint, colour, (p.lit || held > 0.5 ? 1 : 0.85) * there);
      tint(p.glow, colour, Math.min(1, 0.55 + (still ? 0 : 0.2 * breath) + swell) * there);
    });
  }
}

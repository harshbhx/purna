// Which thing a hand means. The kit says which one a hand's ray met first, and from a lap that's often a nearer one than the
// one it's aimed at. So the engine's own rule is asked instead (Core/Aim): for the light round the foot of whatever is pointed
// at, and for the pinch. A pinch on the thing itself, and a fingertip, are taken as the kit gives them.

import { Interactor } from "SpectaclesInteractionKit.lspkg/Core/Interactor/Interactor";
import { Meant } from "./Core/Aim";
import type { ThingView } from "./ThingView";

/** The kit's TargetingMode.Indirect: from afar. */
const AFAR = 2;

export class Aiming {
  private hands: { by: Interactor | null; on: ThingView | null; marks: ThingView | null }[] = [];
  private rule = new Meant();
  /** `things`: everything on the table that a hand could mean just now. */
  constructor(private things: () => ThingView[]) {}

  /** The one it means, when the kit says its ray met `met`. */
  meant(by: Interactor | null, met: ThingView): ThingView {
    if (!by || by.activeTargetingMode !== AFAR || !by.startPoint || !by.direction) return met;
    const from = by.startPoint, way = by.direction.normalize(), all = this.things();
    this.rule.again();
    for (const v of all) { const t = v.target(); this.rule.try(t.key, from, way, t.x, t.y, t.z, t.halfW); }
    for (const v of all) if (v.target().key === this.rule.id) return v;
    return met;
  }

  private hand(by: Interactor | null) {
    for (const h of this.hands) if (h.by === by) return h;
    const h = { by, on: null as ThingView | null, marks: null as ThingView | null };
    this.hands.push(h);
    return h;
  }
  enter(by: Interactor | null, on: ThingView) { const h = this.hand(by); h.on = on; this.mark(h); }
  /** The kit may say a hand has come to the next one before it says it has left the last. */
  leave(by: Interactor | null, off: ThingView) { const h = this.hand(by); if (h.on !== off) return; h.on = null; this.mark(h); }
  /** Once a frame: a hand can turn from one to the next while the kit still says it's on the same one. */
  update() { for (const h of this.hands) this.mark(h); }
  private mark(h: { by: Interactor | null; on: ThingView | null; marks: ThingView | null }) {
    const now = h.on ? this.meant(h.by, h.on) : null;
    if (now === h.marks) return;
    if (h.marks) h.marks.point(false);
    if (now) now.point(true);
    h.marks = now;
  }
}

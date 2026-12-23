// A pill: a real slab with a word on it, or a face and a word. It has four states: at rest, pointed at (it comes forward
// 4 mm and its edge lights up), pressed (it goes in) and switched off.
import type { Matrix4, Vector3 } from "three";
import { FACE_LINE, FACES } from "@/lib/faces";
import { pxPerCm } from "@/lib/xr-size";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { meetsPanel, overPanel } from "./aim";
import { between, toward } from "./ease";
import { AWAY, sizeOf, TYPE, type PillBox, type PillSpec } from "./layout";
import type { Mark, Marks } from "./marks";
import type { Cut, Sheet } from "./sheet";
import { GLASS, type Slab, type Slabs } from "./slabs";

/** How thick a pill is, how high it stands off the glass at rest, and how far it moves (cm). */
const THICK = 1.2, STAND = 0.18, OUT = 0.4, IN = 0.62;
/** A little room round a pill still counts as the pill: hands are never quite still. */
const SPARE = 1;

export function faceCut(sheet: Sheet, feel: Comfort, px: number): Cut {
  return sheet.cut(`face|${feel}|${px}`, px, px, (g) => {
    g.scale(px / 48, px / 48);
    g.lineCap = g.lineJoin = "round";
    for (const l of FACES[feel]) { g.save(); g.translate(l.right ?? 0, 0); g.lineWidth = l.wide ?? FACE_LINE; g.stroke(new Path2D(l.d)); g.restore(); }
  }, true);
}

export class Pill {
  spec: PillSpec | null = null;
  /** How much of it shows (0 to 1), and whether it can be pressed right now. */
  seen = 0;
  live = false;
  private box: PillBox = { id: "", x: 0, y: 0, w: 1, h: 1, r: 1 };
  private point = 0; private press = 0; private off = 0;
  private wantPoint = false; private wantPress = false;
  private slab: Slab; private word: Mark; private above: Mark; private face: Mark;
  private size = 1; private wide = 0; private tall = 0; private drop = 0; private aboveW = 0; private aboveH = 0;

  constructor(private slabs: Slabs, marks: Marks) {
    this.slab = slabs.take();
    this.word = marks.take();
    this.above = marks.take();
    this.face = marks.take();
  }

  /** Gives it its words and its place in the frame. `scale`: how much bigger than on a shelf a metre away. */
  set(spec: PillSpec, box: PillBox, sheet: Sheet, scale = 1) {
    this.spec = spec;
    this.box = box;
    this.size = scale;
    this.point = this.press = 0;
    this.wantPoint = this.wantPress = false;
    this.off = spec.off ? 1 : 0;
    const em = sizeOf("pill"), w = sheet.word(spec.label, TYPE.pill, em * pxPerCm(AWAY));
    const light = this.slabs.adds;
    this.word.cut(w).ink(spec.main && !light ? GLASS.night : GLASS.white);
    this.wide = w.wide * em * scale;
    this.tall = (w.h / w.size) * em * scale;
    // Capitals sit in the middle of the pill, not the line they're on.
    this.drop = (w.base - 0.34) * em * scale;
    if (spec.above) {
      const s = sizeOf("above"), a = sheet.word(spec.above, TYPE.above, s * pxPerCm(AWAY));
      this.above.cut(a).ink(GLASS.soft);
      this.aboveW = a.wide * s * scale;
      this.aboveH = (a.h / a.size) * s * scale;
    }
    if (spec.feel) this.face.cut(faceCut(sheet, spec.feel, 150)).ink(GLASS.white);
    if (light) this.slab.skin(spec.main ? GLASS.glow : GLASS.pill, 1, spec.main ? GLASS.glowRim : GLASS.pillRim, spec.main ? 1 : 0.6);
    else this.slab.skin(spec.main ? GLASS.main : GLASS.pill, 1, spec.main ? GLASS.mainRim : GLASS.pillRim, spec.main ? 0.5 : 0.6);
    this.live = false;
  }
  clear() { this.spec = null; this.live = false; this.seen = 0; this.draw(null); }

  get id() { return this.spec?.id ?? ""; }
  get canPress() { return !!this.spec && this.live && !this.spec.off && this.seen > 0.6; }
  pointed(on: boolean) { this.wantPoint = on; }
  pressed(on: boolean) { this.wantPress = on; if (on) this.press = Math.max(this.press, 0.6); }

  /** How far along a ray it is, or -1. `spare`: extra room round it (cm). */
  met(o: Vector3, d: Vector3, f: Matrix4, spare = SPARE): number {
    const b = this.box;
    return this.canPress ? meetsPanel(o, d, f, b.x, b.y, THICK, b.w / 2 + spare, b.h / 2 + spare) : -1;
  }
  /** How far a fingertip is in front of it (cm), or Infinity when it isn't over it. */
  under(p: Vector3, f: Matrix4): number { const b = this.box; return this.canPress ? overPanel(p, f, b.x, b.y, STAND + THICK, b.w / 2, b.h / 2) : Infinity; }

  step(dt: number) {
    this.point = toward(this.point, this.wantPoint && this.canPress ? 1 : 0, dt / 0.14);
    this.press = toward(this.press, this.wantPress ? 1 : 0, dt / (this.wantPress ? 0.07 : 0.22));
    this.off = toward(this.off, this.spec?.off ? 1 : 0, dt / 0.2);
  }

  /** How far it stands off the glass (cm). */
  get lift() { return STAND + between(this.point * OUT, -IN, this.press); }
  /** Where its shadow falls on the glass. */
  get place(): PillBox { return this.box; }

  draw(f: Matrix4 | null, rise = 0) {
    const s = f && this.spec ? this.seen : 0;
    this.slab.seen(s);
    this.word.alpha(s * (1 - 0.55 * this.off));
    this.above.alpha(this.spec?.above ? s * 0.95 : 0);
    this.face.alpha(this.spec?.feel ? s : 0);
    if (!f || !this.spec || s <= 0) return;
    const b = this.box, y = b.y + rise, z = this.lift + THICK / 2, front = this.lift + THICK + 0.07;
    this.slab.at(f, b.x, y, z, b.w, b.h, THICK, b.r).now(this.point, this.press, this.off, this.spec.main ? 2 : 1);
    if (this.spec.feel && b.beside) {
      const face = b.h * 0.7, left = b.x - (face + 1.8 + this.wide) / 2;
      this.face.at(f, left + face / 2, y, front, face, face);
      this.word.at(f, left + face + 1.8 + this.wide / 2, y + this.drop, front, this.wide, this.tall);
    } else if (this.spec.feel) {
      const face = b.h * 0.44;
      this.face.at(f, b.x, y + b.h * 0.15, front, face, face);
      this.word.at(f, b.x, y - b.h * 0.27 + this.drop, front, this.wide, this.tall);
    } else if (this.spec.above) {
      this.above.at(f, b.x, y + b.h * 0.21, front, this.aboveW, this.aboveH);
      this.word.at(f, b.x, y - b.h * 0.17 + this.drop, front, this.wide, this.tall);
    } else this.word.at(f, b.x, y + this.drop, front, this.wide, this.tall);
  }
}

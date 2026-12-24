// Where things float on a screen of any shape: three lanes across the table, at the places and sizes the round's own camera sees
// them (table/camera.ts), so that the far ones are a little smaller, as on a real table.
import { LARGE_SCALE } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { camera, project } from "../table/camera";

/** The far lane, the middle one and the near one: cm toward the person from the middle of the table, on a wide screen, on a phone held
 *  sideways and on a tall screen. Nothing floats under Pause and Stop, or a touch meant for it would end the warm-up. */
const WIDE = [-11, 1, 12], LOW = [4.5, 12, 19.5], TALL = [-13, 4, 20];
/** How big a thing is (cm). On a phone held upright less of the table fits across, so it's a little bigger there. */
const SIZE = { wide: 6.6, tall: 8 };
/** A picture shows 10.5 cm with a thing of 6 in the middle of it (scripts/follow/cut.ts). */
export const FRAME = 10.5 / 6;

export interface Lane { /** The middle of a thing, from the top (px). */ y: number; /** How wide a thing is (px). */ size: number }

export function lanes(w: number, h: number, large: boolean): Lane[] {
  const wide = w >= h, { vp } = camera(w / Math.max(1, h), 0), cm = (wide ? SIZE.wide : SIZE.tall) * (large ? LARGE_SCALE : 1);
  return (!wide ? TALL : h < 500 ? LOW : WIDE).map((u) => {
    const c = project(vp, 0, cm * 0.22, u), e = project(vp, cm / 2, cm * 0.22, u);
    return { y: ((1 - c.y) / 2) * h, size: Math.abs(e.x - c.x) * w };
  });
}

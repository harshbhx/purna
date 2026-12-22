// Reads a model packed by tools/scripts/models.mjs. Pure: no Lens calls.
//
// Models come from Blender with only soft, directionless shade in their colours, so any light can fall on them. The glasses have no
// lights of ours, so the light from the left is painted on here, the same as on the shapes made in code.

import { Packed } from "./Letters";
import { Shape, paint } from "./Shapes";

/** Corners (place, facing, colour, glow), then triangles. Places are in 1/20000 of the thing's width. */
export function readModel(text: string): Shape {
  const p = new Packed(text), corners = p.u16(), triangles = p.u16(), data: number[] = [], index: number[] = [];
  if (corners < 3 || p.left < corners * 13 + triangles * 6) throw new Error("not a whole model");
  for (let i = 0; i < corners; i++) {
    const x = p.i16() / 20000, y = p.i16() / 20000, z = p.i16() / 20000;
    const side = (v: number) => (v > 127 ? v - 256 : v) / 127, nx = side(p.u8()), ny = side(p.u8()), nz = side(p.u8());
    const r = p.u8() / 255, g = p.u8() / 255, b = p.u8() / 255, glow = p.u8() / 255;
    const k = paint([nx, ny, nz]), light = k + (1 - k) * glow;
    data.push(x, y, z, nx, ny, nz, Math.min(1, r * light), Math.min(1, g * light), Math.min(1, b * light), 1);
  }
  for (let i = 0; i < triangles * 3; i++) {
    const v = p.u16();
    if (v >= corners) throw new Error("a triangle points past the last corner");
    index.push(v);
  }
  return { data, index };
}

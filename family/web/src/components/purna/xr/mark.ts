// One petal of the mark, for the sheet: the shape from lib/flower.ts, filling a piece 125 by 200 pixels.
import { MARK } from "@/lib/flower";

/** The petal is 25 wide and 42 tall in the mark's box of 100, with its tip at 0.5 and its middle at 50. */
export function mark(g: CanvasRenderingContext2D) {
  const k = 200 / 43;
  g.scale(k, k);
  g.translate(125 / 2 / k - 50, 0);
  g.fill(new Path2D(MARK));
}

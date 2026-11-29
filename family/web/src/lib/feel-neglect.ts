// Feel neglect for the 3D glasses view on /play: how much of something a person with neglect notices, by where it sits
// relative to where the head points. The same rule as the Lens (PurnaController.seen in Assets/Scripts), so the web
// and the glasses fade things the same way. Angles are degrees; positive = further toward the neglected side.

export type FeelLevel = "off" | "mild" | "strong";

/** Fraction of an object that is noticed (0..1) at `relDeg` degrees toward the neglected side of the gaze. */
export function seenFraction(relDeg: number, level: FeelLevel): number {
  if (level === "off") return 1;
  if (level === "strong") return relDeg <= 0 ? 1 : Math.max(0, 1 - relDeg / 8); // gone within 8 degrees
  return relDeg <= 2 ? 1 : Math.max(0.15, 1 - (relDeg - 2) / 25); // mild: fades gently, never fully
}

/** How dark the whole view gets at full fade: a soft shade over the room, never a black wall. */
const SHADE: Record<FeelLevel, number> = { off: 0, mild: 0.42, strong: 0.62 };

/**
 * A CSS gradient that shades the neglected side of the whole view to match `seenFraction`, measured in real angles.
 * `width` is the view in pixels and `hfovDeg` the camera's horizontal field of view.
 */
export function shadeGradient(level: FeelLevel, side: "L" | "R", width: number, hfovDeg: number): string {
  if (level === "off" || width <= 0) return "none";
  const half = width / 2;
  const t = Math.tan(((hfovDeg / 2) * Math.PI) / 180);
  // Pixels from the neglected edge to the point `deg` degrees toward that side from the centre.
  const at = (deg: number) => half - (half * Math.tan((deg * Math.PI) / 180)) / t;
  // The shade eases in over a wider arc than the objects fade, so it never shows an edge.
  const [from, to] = level === "strong" ? [0, 16] : [2, 32];
  const stops: string[] = [];
  for (let deg = to; deg >= from; deg -= 1) {
    const k = (deg - from) / (to - from);
    const a = SHADE[level] * k * k * (3 - 2 * k);
    stops.push(`rgb(12 8 5 / ${a.toFixed(3)}) ${at(deg).toFixed(1)}px`);
  }
  // The first stop's colour carries on to the edge, so the far side keeps the full shade.
  return `linear-gradient(${side === "R" ? "270deg" : "90deg"}, ${stops.join(", ")})`;
}

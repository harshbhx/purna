// What sits on the table, drawn as SVG: a clay lamp, whole or broken, and a cup and an apple in the same style.
import type { ItemJson } from "@/lib/types";
import { cn } from "@/lib/utils";

type Drawable = Pick<ItemJson, "id" | "x" | "u" | "kind" | "chip"> & { scale?: number };
const place = (it: Drawable) => `translate(${it.x} ${it.u})${it.scale && it.scale !== 1 ? ` scale(${it.scale})` : ""}`;

export function Lamp({ it, lit }: { it: Drawable; lit: boolean }) {
  if (it.kind === "whole") {
    return (
      <g className={cn("nt-lamp", lit && "lit")} transform={place(it)} data-id={it.id}>
        <circle className="nt-glow" cx="0" cy="-0.6" r="7" />
        <path className="nt-bowl" d="M-3.1,-0.2 Q-2.6,2.3 0,2.4 Q2.6,2.3 3.1,-0.2 L4.2,-0.9 L2.6,-0.9 Q0,-1.6 -2.6,-0.9 Z" />
        <path className="nt-flame" d="M0,-5.6 C1.3,-3.6 1.4,-2 0,-1.1 C-1.4,-2 -1.3,-3.6 0,-5.6 Z" />
      </g>
    );
  }
  // The same lamp, filled in the same clay, with a wide wedge missing: the rim is gone from just past the middle
  // down to the shoulder. Whole and chipped differ only in shape, never in colour or fill, so finding the chipped
  // ones takes looking at each side of each lamp, not telling colours apart. A gap on the right takes the spout.
  const d = it.chip === "L"
    ? "M-0.9,-1.15 Q0.6,-1.45 2.6,-0.9 L4.2,-0.9 L3.1,-0.2 Q2.6,2.3 0,2.4 Q-1.95,2.33 -2.72,0.9 Z"
    : "M0.9,-1.15 Q-0.6,-1.45 -2.6,-0.9 L-3.1,-0.2 Q-2.6,2.3 0,2.4 Q1.95,2.33 2.72,0.9 Z";
  return (
    <g className="nt-lamp nt-chip" transform={place(it)} data-id={it.id}>
      <path className="nt-bowl" d={d} />
    </g>
  );
}

/** A handleless cup and an apple in the same drawing style as Lamp (same scale; gap on the left or the right). */
export function TableItem({ it, lit, theme = "lamps" }: { it: Drawable; lit: boolean; theme?: "lamps" | "cups" | "apples" }) {
  if (theme === "lamps") return <Lamp it={it} lit={lit} />;
  const chip = it.kind === "chipped" ? it.chip : null;
  const mirror = chip === "R" ? -1 : 1; // drawings below have the gap on the left; mirror for the right
  if (theme === "cups") {
    const whole = "M-2.7,-1.3 L2.7,-1.3 L2.1,2.2 Q0,2.7 -2.1,2.2 Z";
    const chipped = "M-1.3,-1.3 L2.7,-1.3 L2.1,2.2 Q0,2.7 -2.1,2.2 L-2.45,0.2";
    return (
      <g className={cn("nt-lamp nt-cup", chip && "nt-chip", lit && "lit")} transform={place(it)} data-id={it.id}>
        {!chip && <circle className="nt-glow" cx="0" cy="-0.6" r="7" />}
        <g transform={`scale(${mirror} 1)`}><path className="nt-bowl" d={chip ? chipped : whole} /></g>
        {!chip && <ellipse className="nt-tea" cx="0" cy="-1.05" rx="2.4" ry=".35" />}
        {!chip && <path className="nt-steam" d="M-0.8,-1.9 C-1.6,-2.9 0,-3.5 -0.8,-4.7 M0.9,-1.9 C0.1,-2.9 1.7,-3.5 0.9,-4.7" />}
      </g>
    );
  }
  const body = "M0,-0.9 C1.2,-1.9 3.3,-1.4 3.2,0.7 C3.1,2.2 1.8,3 0.9,2.7 C0.5,2.6 -0.5,2.6 -0.9,2.7 C-1.8,3 -3.1,2.2 -3.2,0.7 C-3.3,-1.4 -1.2,-1.9 0,-0.9 Z";
  // Bitten: the same outline with a scoop out of the left side.
  const bitten = "M0,-0.9 C1.2,-1.9 3.3,-1.4 3.2,0.7 C3.1,2.2 1.8,3 0.9,2.7 C0.5,2.6 -0.5,2.6 -0.9,2.7 C-1.8,3 -2.6,2.5 -2.9,1.75 A1.3,1.3 0 0 0 -2.85,-0.55 C-2.3,-1.6 -1,-1.7 0,-0.9";
  return (
    <g className={cn("nt-lamp nt-apple", chip && "nt-chip", lit && "lit")} transform={place(it)} data-id={it.id}>
      {!chip && <circle className="nt-glow" cx="0" cy="0.4" r="7" />}
      <g transform={`scale(${mirror} 1)`}><path className="nt-bowl" d={chip ? bitten : body} /></g>
      <path className="nt-stem" d="M0,-0.9 L0.2,-2.2" />
    </g>
  );
}

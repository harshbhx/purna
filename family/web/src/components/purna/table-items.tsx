// What sits on the table, drawn flat (SVG): a clay lamp, whole or broken, and the daisy, cup, apple and biscuit in the same style.
import type { ReactNode } from "react";
import type { ItemJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";

type Drawable = Pick<ItemJson, "id" | "x" | "u" | "kind" | "chip"> & { scale?: number };
const place = (it: Drawable) => `translate(${it.x} ${it.u})${it.scale && it.scale !== 1 ? ` scale(${it.scale})` : ""}`;

// A round clay lamp, the same left and right, so the only thing that differs is a missing piece. The broken one is the
// same lamp in the same clay with one side gone from the rim to the foot: shape tells them apart, never colour.
const BOWL = "M-3.4,-0.8 C-3.4,1.5 -1.9,2.7 0,2.7 C1.9,2.7 3.4,1.5 3.4,-0.8 C3.4,-1.5 1.9,-2 0,-2 C-1.9,-2 -3.4,-1.5 -3.4,-0.8 Z";
const OPEN = "M-2.75,-0.85 C-2.75,-0.4 -1.5,-0.05 0,-0.05 C1.5,-0.05 2.75,-0.4 2.75,-0.85 C2.75,-1.3 1.5,-1.55 0,-1.55 C-1.5,-1.55 -2.75,-1.3 -2.75,-0.85 Z";
const BOWL_BROKEN = "M-0.9,-1.94 L-1.35,-1.35 L-0.85,-0.8 L-1.75,-0.2 L-1.3,0.45 L-2.3,1 L-2.05,1.95 C-1.4,2.45 -0.75,2.7 0,2.7 C1.9,2.7 3.4,1.5 3.4,-0.8 C3.4,-1.5 1.9,-2 0,-2 C-0.3,-2 -0.6,-1.98 -0.9,-1.94 Z";
const OPEN_BROKEN = "M-0.75,-1.5 L-1,-1.3 L-0.45,-0.75 L-1.05,-0.15 C-0.7,-0.08 -0.35,-0.05 0,-0.05 C1.5,-0.05 2.75,-0.4 2.75,-0.85 C2.75,-1.3 1.5,-1.55 0,-1.55 C-0.25,-1.55 -0.5,-1.53 -0.75,-1.5 Z";

export function Lamp({ it, lit }: { it: Drawable; lit: boolean }) {
  const broken = it.kind === "chipped";
  return (
    <g className={cn("nt-lamp", broken && "nt-chip", lit && !broken && "lit")} transform={place(it)} data-id={it.id}>
      {!broken && <circle className="nt-glow" cx="0" cy="-0.6" r="7" />}
      <g transform={broken && it.chip === "R" ? "scale(-1 1)" : undefined}>
        <path className="nt-bowl" d={broken ? BOWL_BROKEN : BOWL} />
        <path className="nt-open" d={broken ? OPEN_BROKEN : OPEN} />
      </g>
      {!broken && <path className="nt-flame" d="M0,-6 C1.3,-3.9 1.45,-2.2 0,-1.1 C-1.45,-2.2 -1.3,-3.9 0,-6 Z" />}
    </g>
  );
}

/** Twelve petals round a heart; the ones on the broken side are gone, and the green under them shows. */
const PETAL = "M0,-0.9 C-0.75,-1.6 -0.9,-2.7 0,-3.3 C0.9,-2.7 0.75,-1.6 0,-0.9 Z";
const PETALS = Array.from({ length: 12 }, (_, k) => 15 + k * 30);                                   // from the top, clockwise: 195 to 345 are the left
const BISCUIT = "M3.23,0.40 L3.15,0.63 L2.93,0.93 L3.01,1.52 L2.92,1.73 L2.50,2.01 L2.35,2.59 L2.19,2.75 L1.70,2.84 L1.33,3.32 L1.12,3.41 L0.63,3.31 L0.11,3.61 L-0.11,3.61 L-0.53,3.33 L-1.12,3.41 L-1.33,3.32 L-1.61,2.90 L-2.19,2.75 L-2.35,2.59 L-2.44,2.10 L-2.92,1.73 L-3.01,1.52 L-2.91,1.03 L-3.21,0.51 L-3.21,0.29 L-2.93,-0.13 L-3.01,-0.72 L-2.92,-0.93 L-2.50,-1.21 L-2.35,-1.79 L-2.19,-1.95 L-1.70,-2.04 L-1.33,-2.52 L-1.12,-2.61 L-0.63,-2.51 L-0.11,-2.81 L0.11,-2.81 L0.53,-2.53 L1.12,-2.61 L1.33,-2.52 L1.61,-2.10 L2.19,-1.95 L2.35,-1.79 L2.44,-1.30 L2.92,-0.93 L3.01,-0.72 L2.91,-0.23 L3.21,0.29 Z";
const BISCUIT_BITTEN = "M3.23,0.40 L3.15,0.63 L2.93,0.93 L3.01,1.52 L2.92,1.73 L2.50,2.01 L2.35,2.59 L2.19,2.75 L1.70,2.84 L1.33,3.32 L1.12,3.41 L0.63,3.31 L0.11,3.61 L-0.11,3.61 L-0.53,3.33 L-1.12,3.41 L-1.33,3.32 L-1.48,3.10 L-1.12,2.29 L-1.14,1.62 L-1.40,1.10 L-1.25,0.31 L-1.36,-0.22 L-1.10,-0.96 L-1.09,-1.44 L-1.18,-1.77 L-1.41,-2.42 L-1.24,-2.58 L-0.87,-2.56 L-0.53,-2.53 L-0.11,-2.81 L0.11,-2.81 L0.53,-2.53 L1.12,-2.61 L1.33,-2.52 L1.61,-2.10 L2.19,-1.95 L2.35,-1.79 L2.44,-1.30 L2.92,-0.93 L3.01,-0.72 L2.91,-0.23 L3.21,0.29 Z";
const HOLES = [[0, 0], [1.15, 0], [-1.15, 0], [0.58, -1.05], [-0.58, -1.05], [0.58, 1.05], [-0.58, 1.05], [2.1, 0.75], [2.1, -0.75], [1.35, 1.9], [1.35, -1.9]];

/** Anything that can stand on the table, in the same drawing style and scale as Lamp, with its gap on the left or the right. */
export function TableItem({ it, lit, theme = "lamps" }: { it: Drawable; lit: boolean; theme?: Theme }) {
  if (theme === "lamps") return <Lamp it={it} lit={lit} />;
  const chip = it.kind === "chipped" ? it.chip : null;
  const mirror = `scale(${chip === "R" ? -1 : 1} 1)`; // drawings below have the gap on the left; mirror for the right
  const group = (kind: string, children: ReactNode) => (
    <g className={cn("nt-lamp", `nt-${kind}`, chip && "nt-chip", lit && "lit")} transform={place(it)} data-id={it.id}>
      {!chip && <circle className="nt-glow" cx="0" cy="0" r="7" />}
      <g transform={mirror}>{children}</g>
    </g>
  );
  if (theme === "flowers") {
    return group("daisy", <>
      <circle className="nt-leaf" r="1.35" />
      {PETALS.filter((a) => !chip || a < 200 || a > 340).map((a) => <path key={a} className="nt-petal" d={PETAL} transform={`rotate(${a})`} />)}
      <circle className="nt-heart" r="1.08" />
    </>);
  }
  if (theme === "biscuits") {
    return group("biscuit", <>
      <path className="nt-bowl" d={chip ? BISCUIT_BITTEN : BISCUIT} />
      {!chip && <circle className="nt-icing" cy="0.4" r="2.35" />}
      <g className="nt-holes">{HOLES.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y + 0.4} r="0.2" />)}</g>
    </>);
  }
  if (theme === "cups") {
    const whole = "M-2.7,-1.3 L2.7,-1.3 L2.1,2.2 Q0,2.7 -2.1,2.2 Z";
    const chipped = "M-0.7,-1.3 L2.7,-1.3 L2.1,2.2 Q0,2.7 -2.1,2.2 L-2.45,0.2 L-1.55,0.35 L-1.3,-0.5 L-0.75,-0.45 Z";
    return group("cup", <>
      <path className="nt-bowl" d={chip ? chipped : whole} />
      {!chip && <ellipse className="nt-tea" cx="0" cy="-1.2" rx="2.55" ry=".42" />}
      {!chip && <path className="nt-steam" d="M-0.8,-2 C-1.6,-3 0,-3.6 -0.8,-4.8 M0.9,-2 C0.1,-3 1.7,-3.6 0.9,-4.8" />}
    </>);
  }
  const body = "M0,-0.9 C1.2,-1.9 3.3,-1.4 3.2,0.7 C3.1,2.2 1.8,3 0.9,2.7 C0.5,2.6 -0.5,2.6 -0.9,2.7 C-1.8,3 -3.1,2.2 -3.2,0.7 C-3.3,-1.4 -1.2,-1.9 0,-0.9 Z";
  // Bitten: the same outline with a scoop out of the left side.
  const bitten = "M0,-0.9 C1.2,-1.9 3.3,-1.4 3.2,0.7 C3.1,2.2 1.8,3 0.9,2.7 C0.5,2.6 -0.5,2.6 -0.9,2.7 C-1.3,2.83 -1.7,2.75 -2.05,2.5 A2,2 0 0 0 -1.75,-1.28 C-1.2,-1.42 -0.5,-1.3 0,-0.9 Z";
  return group("apple", <>
    <path className="nt-bowl" d={chip ? bitten : body} />
    <path className="nt-stem" d="M0,-0.9 L0.2,-2.2" />
  </>);
}

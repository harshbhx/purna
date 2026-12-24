// A round, as its flower: one petal for each whole one on the table, lit if it was found, with the count of each side under
// it. Left is on the left and right is on the right, so it reads the way the table stood. With up to 14 petals the counts sit
// in the corners at its foot. With more it's round at the foot too, and in some languages the counts are too long for a corner
// ("6 में से 6"): then they go under it.
import { cn } from "@/lib/utils";
import type { Petal } from "@/lib/flower";
import { Flower } from "./flower";

export function RoundFlower({ petals, left, right, words, label, blooms = false, ground = "night", className }: {
  petals: Petal[]; left: [found: number, of: number]; right: [found: number, of: number];
  words: { left: string; right: string; of: (a: number, b: number) => string }; label: string;
  blooms?: boolean; ground?: "night" | "light" | "page"; className?: string;
}) {
  const side = (name: string, [a, b]: [number, number], lit: boolean) => (
    <p className={cn("m-0 flex flex-col", lit ? "items-start text-left" : "items-end text-right")}>
      <span className="display text-[clamp(30px,3.6vw,46px)] leading-none font-extrabold tabular-nums">{words.of(a, b)}</span>
      <span className="mt-2 flex items-center gap-2 text-[18px] leading-tight text-muted-foreground">
        <span aria-hidden="true" className={cn("size-3.5 shrink-0 rounded-full", lit ? "bg-marigold" : ground === "night" ? "bg-white" : ground === "page" ? "bg-foreground" : "bg-night")} />{name}
      </span>
    </p>
  );
  const corners = petals.length <= 14 && [left, right].every(([a, b]) => words.of(a, b).length <= 6);
  return (
    <div role="group" aria-label={label} className={cn("@container flex flex-col", className)}>
      <Flower petals={petals} blooms={blooms} ground={ground} className="aspect-square" />
      {/* The corners shrink with the flower and the figures don't: in a small one they'd lie on petals of their own colour, so there they stand lower. */}
      <div className={cn("flex items-end justify-between", corners ? "-mt-[3%] @min-[300px]:-mt-[11%]" : "mt-3")}>{side(words.left, left, true)}{side(words.right, right, false)}</div>
    </div>
  );
}

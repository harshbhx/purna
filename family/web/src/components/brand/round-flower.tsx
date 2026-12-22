// A round, as its flower: one petal for each whole one on the table, lit if it was found, with the count of each side beside
// it. Left is on the left and right is on the right, so it reads the way the table stood.
import { cn } from "@/lib/utils";
import type { Petal } from "@/lib/flower";
import { Flower } from "./flower";

export function RoundFlower({ petals, left, right, words, label, blooms = false, ground = "night", className }: {
  petals: Petal[]; left: [found: number, of: number]; right: [found: number, of: number];
  words: { left: string; right: string; of: (a: number, b: number) => string }; label: string;
  blooms?: boolean; ground?: "night" | "light"; className?: string;
}) {
  const side = (name: string, [a, b]: [number, number], lit: boolean) => (
    <p className={cn("m-0 flex flex-col", lit ? "items-end text-right" : "items-start text-left")}>
      <span className="display text-[clamp(26px,3.4vw,42px)] leading-none font-extrabold tabular-nums">{words.of(a, b)}</span>
      <span className="mt-2 flex items-center gap-2 text-[17px] leading-tight text-muted-foreground">
        <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-full", lit ? "bg-marigold" : ground === "night" ? "bg-white" : "bg-night")} />{name}
      </span>
    </p>
  );
  return (
    <div role="group" aria-label={label} className={cn("grid grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)_minmax(0,1fr)] items-center gap-3 sm:gap-6", className)}>
      {side(words.left, left, true)}
      <Flower petals={petals} blooms={blooms} ground={ground} className="aspect-square" />
      {side(words.right, right, false)}
    </div>
  );
}

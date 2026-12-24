// The test bench's own chart (tools/scripts/bench-chart.ts), on the white it's drawn for. A phone gets the narrow one, on
// which the letters stay large enough to read.
import { cn } from "@/lib/utils";

export function BenchChart({ alt, className }: { alt: string; className?: string }) {
  return (
    <picture>
      <source media="(max-width: 640px)" srcSet="/img/bench-narrow.svg" width={390} height={736} />
      <img src="/img/bench.svg" alt={alt} width={560} height={680} loading="lazy" className={cn("block h-auto w-full", className)} />
    </picture>
  );
}

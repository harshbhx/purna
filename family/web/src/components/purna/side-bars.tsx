// Left and right found as two bars. The numbers are text, so colour is never the only signal.
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** `big`: for the one round that matters on a page, easy to read from arm's length. */
export function SideBars({ leftHits, leftTotal, rightHits, rightTotal, big = false }: { leftHits: number; leftTotal: number; rightHits: number; rightTotal: number; big?: boolean }) {
  const tr = useT();
  const row = (label: string, h: number, t: number, cls: string) => (
    <div className={cn("grid items-center", big ? "grid-cols-[minmax(3.4rem,auto)_1fr_auto] gap-4 text-[18px]" : "grid-cols-[minmax(44px,auto)_1fr_34px] gap-2.5 text-[14px]")}>
      <span className={big ? "font-semibold" : "text-muted-foreground"}>{label}</span>
      <div role="img" aria-label={tr.foundOf(label, h, t)} className={cn("overflow-hidden rounded-full bg-muted", big ? "h-4" : "h-2")}>
        <div className={`h-full rounded-full ${cls}`} style={{ width: `${t ? Math.round((h / t) * 100) : 0}%` }} />
      </div>
      <span className={cn("text-right tabular-nums", big && "font-semibold")}>{h}/{t}</span>
    </div>
  );
  return (
    <div className={cn("flex flex-col", big ? "gap-3" : "gap-1.5")}>
      {row(tr.left, leftHits, leftTotal, "bg-side-l")}
      {row(tr.right, rightHits, rightTotal, "bg-side-r")}
    </div>
  );
}

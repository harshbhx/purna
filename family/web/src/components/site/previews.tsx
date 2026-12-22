// Two pieces of the real product on the public pages: a family's round and a therapist's replay. The same components as
// the app, from the same example data (simulated players), so what's promised here is what's there. Loaded after the page.
import { lazy, Suspense, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSite } from "./site";

const Family = lazy(() => import("./preview-parts").then((m) => ({ default: m.FamilyRound })));
const Search = lazy(() => import("./preview-parts").then((m) => ({ default: m.SearchReplay })));

function Frame({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const { t } = useSite();
  return (
    <figure aria-label={label} className="m-0">
      <div className={cn("rounded-[22px] border border-border bg-card p-5 shadow-[var(--raise)] md:p-7", className)}>
        <Suspense fallback={null}>{children}</Suspense>
      </div>
      <figcaption className="mt-3 text-[15px] text-muted-foreground">{t.who.example}</figcaption>
    </figure>
  );
}

export function FamilyPreview({ label }: { label: string }) {
  return <Frame label={label} className="min-h-[500px] md:min-h-[460px]"><Family /></Frame>;
}
export function SearchPreview({ label }: { label: string }) {
  return <Frame label={label} className="min-h-[376px] md:min-h-[460px]"><Search /></Frame>;
}

// A round on the family's page: the latest one large, in one plain sentence; the earlier ones as a line each. Either way
// it opens the search itself.
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtWhen } from "@/lib/format";
import { foundWords, presetName, useLang, useT } from "@/lib/i18n";
import type { SessionCard as Card } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SideBars } from "./side-bars";

const all = (c: Card) => c.leftHits === c.leftTotal && c.rightHits === c.rightTotal;

function Badges({ c, className }: { c: Card; className?: string }) {
  const t = useT();
  return (
    <span className={cn("flex flex-wrap items-center justify-end gap-1.5", className)}>
      {c.comfort && c.comfort !== "fine" && <Badge variant="outline" className="comfort-badge">{t.felt(c.comfort)}</Badge>}
      {all(c) ? <Badge variant="success">{t.allBadge}</Badge> : c.hints > 0 && <Badge variant="warn">{t.hints(c.hints)}</Badge>}
    </span>
  );
}

export function LatestRound({ c, onOpen, children }: { c: Card; onOpen: () => void; children?: ReactNode }) {
  const lang = useLang(), t = useT();
  return (
    <div className="latest-round flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-[var(--raise)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="when text-[16px] text-muted-foreground">{fmtWhen(c.startedAt, lang)}, {presetName(c.preset, lang)}</span>
        <Badges c={c} />
      </div>
      <p className="line m-0 text-[clamp(23px,2.6vw,30px)] leading-[1.2] font-semibold tracking-[-0.015em] text-balance">{foundWords(c, lang)}</p>
      <SideBars {...c} big />
      <div className="flex flex-wrap gap-2.5"><Button id="see-latest" size="lg" variant="outline" onClick={onOpen}>{t.see}</Button>{children}</div>
    </div>
  );
}

export function EarlierRound({ c, onOpen }: { c: Card; onOpen: () => void }) {
  const lang = useLang(), t = useT();
  return (
    <button type="button" onClick={onOpen}
      className="session-card group flex w-full items-center gap-4 border-t border-border px-1 py-3.5 text-left first:border-t-0 hover:bg-muted/60 focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-ring">
      <span className="min-w-0 flex-1">
        <span className="sr-only">{t.openSession} </span>
        <span className="when block text-[17px] font-semibold">{fmtDate(c.startedAt, { weekday: "short", day: "numeric", month: "short" }, lang)}</span>
        <span className="block text-[16px] text-muted-foreground tabular-nums">{t.left} {c.leftHits}/{c.leftTotal}, {t.right.toLowerCase()} {c.rightHits}/{c.rightTotal}</span>
      </span>
      <Badges c={c} className="max-sm:flex-col max-sm:items-end" />
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
    </button>
  );
}

// A search, played back on the table it happened on: seen from above, the lamps light again in the order they were
// found, a numbered line joins them, and a ring marks each one still waiting. Without WebGL2 it's the flat replay.
import { Suspense, useEffect, useMemo, useState } from "react";
import { Replay } from "@/components/purna/replay";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { canDraw } from "@/lib/can-draw";
import { STRINGS, useLang } from "@/lib/i18n";
import { part } from "@/lib/part";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LARGE_SCALE, PRESETS, type Item } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { SearchPath } from "./search-path";
import type { Overhead, TableViewProps } from "./table-view";

/** Where the live table didn't arrive, the page draws the flat one, as it does on a device that can't show the other. */
function Missing({ onFail }: TableViewProps) {
  useEffect(() => { onFail(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
export const LiveTable = part<TableViewProps>(() => import("./table-view"), Missing);
export { canDraw };

/** The lamps found, in order, and how many of them have been shown so far. `ready`: the table is in place. `still`: all at once. */
export function useSearch(session: SessionJson | null, ready: boolean, still: boolean) {
  const order = useMemo(() => session?.near.events.filter((e) => e.r === "lit").map((e) => e.id) ?? [], [session]);
  const [shown, setShown] = useState(0), [again, setAgain] = useState(0);
  useEffect(() => {
    if (!ready || still) { setShown(ready ? order.length : 0); return; }
    const each = Math.min(450, Math.max(170, 3400 / Math.max(1, order.length)));
    let n = 0;
    setShown(0);
    const id = window.setInterval(() => { n += 1; setShown(n); if (n >= order.length) window.clearInterval(id); }, each);
    return () => window.clearInterval(id);
  }, [ready, still, order, again]);
  const lit = useMemo<ReadonlySet<number>>(() => new Set(order.slice(0, shown)), [order, shown]);
  return { order, shown, lit, again, replay: () => setAgain((n) => n + 1) };
}

/** What the search shows, in words, for a screen reader. */
export function searchLabel(session: SessionJson, lang: keyof typeof STRINGS): string {
  const n = session.near;
  return STRINGS[lang].replayAria(n.events.filter((e) => e.r === "lit").length, n.leftTotal - n.leftHits, n.rightTotal - n.rightHits, n.fpChipLeft, n.fpChipRight);
}

/** What stood on the table in a round, from its record. */
export function itemsOf({ settings: s, near }: SessionJson): Item[] {
  const size = (PRESETS[s.preset] ?? PRESETS.standard).nearSizeCm * (s.large ? LARGE_SCALE : 1);
  return near.items.map((it) => ({ ...it, space: "near", side: it.x < 0 ? "L" : "R", sizeCm: size }) as Item);
}

/** `playKey` changes to play it again. */
export function SearchOnTable({ session, playKey = 0, className }: { session: SessionJson; playKey?: number; className?: string }) {
  const lang = useLang(), calm = useReducedMotion();
  const [live, setLive] = useState(canDraw), [place, setPlace] = useState<Overhead | null>(null);
  const items = useMemo(() => itemsOf(session), [session]);
  const search = useSearch(session, !!place, calm);
  useEffect(() => { if (playKey) search.replay(); }, [playKey]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!live) return <Replay session={session} replayKey={playKey} className={className} />;
  return (
    <div className={cn("relative aspect-[41/29] w-full overflow-hidden rounded-2xl bg-night", className)}>
      <Suspense fallback={null}>
        <LiveTable items={items} lit={search.lit} theme={session.settings.theme ?? "lamps"} side={session.settings.side === "R" ? "R" : "L"} large={!!session.settings.large} neglect="off"
          cx={0} cue="none" beam={0} selected={null} dwell={0} rocked={null} above dim={1} onOverhead={setPlace} onFail={() => setLive(false)}>
          {place && <SearchPath place={place} order={search.order} shown={search.shown} items={items} label={searchLabel(session, lang)} />}
        </LiveTable>
      </Suspense>
    </div>
  );
}

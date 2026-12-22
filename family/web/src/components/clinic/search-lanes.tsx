// A search as a score: time runs from left to right, one lane for each side of the table, a dot for each find, a cross for
// each broken one touched, and a bell where a hint came. Two rounds share the same seconds, so then and now can be compared.
import { Bell, Sun } from "lucide-react";
import { memo } from "react";
import { fmtDate } from "@/lib/format";
import { momentWords, type SearchTime } from "@/lib/search-time";
import { sessionSide } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAME = { L: "Left", R: "Right" };
/** How the search ended, and when. */
export function endWords(s: SessionJson, t: SearchTime): string {
  if (s.near.endedBy === "timeout") return `Time ran out at ${Math.round(t.length)} s`;
  if (s.near.endedBy === "complete") return `Everything found in ${Math.round(t.length)} s`;
  return t.ended === null ? "Stopped by hand" : `Stopped by hand at ${Math.round(t.ended)} s`;
}

export const Lanes = memo(function Lanes({ session, time, max, onSeek }: { session: SessionJson; time: SearchTime; max: number; onSeek: (t: number) => void }) {
  const side = sessionSide(session), first = side === "R" ? (["R", "L"] as const) : (["L", "R"] as const), pct = (t: number) => `${(Math.min(t, max) / max) * 100}%`;
  const Hint = session.settings.cueMode === "light" ? Sun : Bell;
  return (
    <div className="grid grid-cols-[52px_minmax(0,1fr)] sm:grid-cols-[64px_minmax(0,1fr)]">
      <span className="col-span-2 mb-4 flex flex-wrap items-baseline justify-between gap-x-4 text-[15px]"><b className="font-semibold">{fmtDate(session.startedAt, { day: "numeric", month: "long" })}</b><span className="relative z-10 bg-card text-muted-foreground min-[400px]:pl-3">{endWords(session, time)}</span></span>
      <span className="flex flex-col text-[14.5px] text-muted-foreground" aria-hidden="true">{first.map((s) => <span key={s} className="flex h-7 items-center">{NAME[s]}</span>)}</span>
      <div className="relative h-14 cursor-pointer" aria-hidden="true" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(((e.clientX - r.left) / Math.max(1, r.width)) * max); }}>
        {first.map((s, i) => <span key={s} className="cl-lane" style={{ top: `${i * 28 + 4}px`, width: pct(time.length) }} />)}
        {time.moments.filter((m) => m.kind === "hint" || m.kind === "sweep").map((m) => <span key={`h${m.t}`} title={`${m.t.toFixed(1)} s: ${momentWords(m, session)}`} className="cl-hint" style={{ left: pct(m.t) }}><Hint strokeWidth={2.6} className={m.kind === "sweep" ? "cl-again" : undefined} /></span>)}
        {time.moments.map((m, i) => (m.kind === "hint" || m.kind === "sweep" ? null : (
          <span key={i} title={`${m.t.toFixed(1)} s: ${momentWords(m, session)}`} className={cn("cl-dot", m.side === "L" ? "cl-left" : "cl-right", m.kind === "broken" && "cl-broken", m.kind === "again" && "cl-back")} style={{ left: pct(m.t), top: `${first.indexOf(m.side!) * 28 + 14}px` }} />
        )))}
      </div>
    </div>
  );
});

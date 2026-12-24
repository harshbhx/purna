// A search on the table it happened on, seen from above: each find numbered and joined by a line, in the order it was
// made; a bell on the ones that came only after a hint; a cross on broken ones touched; and, once the search is over, a
// dashed ring round each whole one never found. The strip along the near edge is where they faced.
import { memo } from "react";
import { TableItem } from "@/components/purna/table-items";
import { STRINGS } from "@/lib/i18n";
import type { Moment } from "@/lib/search-time";
import { sessionSide } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LARGE_SCALE, PRESETS } from "../../../../../Assets/Scripts/Core/PurnaTypes";

const W = 70, D = 45;
/** A bell and a small sun, about 2 cm across: what kind of hint a find came after. */
const BELL = "M0,-1.72 C1.28,-1.72 1.66,-0.78 1.66,0.18 C1.66,0.86 1.86,1.16 2.14,1.5 H-2.14 C-1.86,1.16 -1.66,0.86 -1.66,0.18 C-1.66,-0.78 -1.28,-1.72 0,-1.72 Z";
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

/** A find's number: on a plain disc when they found it themselves, on a bell (or a sun, for light alone) after a hint. */
function Badge({ x, y, n, cued, light }: { x: number; y: number; n: number; cued?: boolean; light: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} className={cued ? "ct-badge ct-cued" : "ct-badge"}>
      {!cued ? <circle r="1.72" /> : light ? <>{RAYS.map((a) => <rect key={a} x="-0.34" y="-2.4" width="0.68" height="1.1" rx="0.3" transform={`rotate(${a})`} />)}<circle r="1.62" /></> : <path d={BELL} />}
      <text y={cued && !light ? 0.92 : 0.82} textAnchor="middle">{n}</text>
    </g>
  );
}

export const SearchTable = memo(function SearchTable({ session, moments, shown, over, className }: {
  session: SessionJson; moments: Moment[]; /** How many of the moments have happened. */ shown: number; /** The search has ended: show what was never found. */ over: boolean; className?: string;
}) {
  const n = session.near, side = sessionSide(session), theme = session.settings.theme ?? "lamps", light = session.settings.cueMode === "light", at = new Map(n.items.map((i) => [i.id, i]));
  const size = (PRESETS[session.settings.preset] ?? PRESETS.standard).nearSizeCm * (session.settings.large ? LARGE_SCALE : 1), k = size / 6;
  const now = moments.slice(0, shown), found = now.filter((m) => m.kind === "found"), lit = new Set(found.map((m) => m.id)), broken = now.filter((m) => m.kind === "broken"), latest = now[now.length - 1];
  const hinting = !over && !latest?.centre && (latest?.kind === "hint" || latest?.kind === "sweep"), again = !over && latest?.kind === "again" ? at.get(latest.id!) : undefined;
  const face = session.head.attention ?? [], most = Math.max(...face, 0.001);
  return (
    <svg viewBox="-36 -26 72 52.9" role="img" className={cn("ct block h-auto w-full", className)}
      aria-label={STRINGS.en.replayAria(found.length, n.leftTotal - n.leftHits, n.rightTotal - n.rightHits, n.fpChipLeft, n.fpChipRight)}>
      <defs>
        <radialGradient id="nt-glow"><stop offset="0" stopColor="#ffb11a" stopOpacity=".5" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`ct-beam-${side}`} x1={side === "R" ? 1 : 0} x2={side === "R" ? 0 : 1} y1="0" y2="0"><stop offset="0" stopColor="#ffb11a" stopOpacity=".85" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x="-36" y="-26" width="72" height="52.9" rx="2.6" className="ct-top" />
      <rect x={side === "R" ? W / 2 - 10 : -W / 2 - 1} y={-D / 2 - 3.5} width="11" height={D + 3.5} fill={`url(#ct-beam-${side})`} className={hinting ? "ct-beam ct-hint" : "ct-beam"} />
      <line x1="0" x2="0" y1={-D / 2 - 3} y2={D / 2} className="ct-middle" />
      {n.items.map((it) => <TableItem key={it.id} it={{ ...it, scale: k }} lit={lit.has(it.id)} theme={theme} />)}
      {found.slice(1).map((m, i) => {
        const a = at.get(found[i].id!)!, b = at.get(m.id!)!, len = Math.hypot(b.x - a.x, b.u - a.u) || 1, cut = Math.min(0.42, (size * 0.42) / len);
        const line = { x1: a.x + (b.x - a.x) * cut, y1: a.u + (b.u - a.u) * cut, x2: b.x - (b.x - a.x) * cut, y2: b.u - (b.u - a.u) * cut, pathLength: 1 };
        return <g key={m.id} className={over ? undefined : "step-draws"}><line {...line} className="ct-under" /><line {...line} className="ct-line" /></g>;
      })}
      {over && n.items.filter((it) => it.kind === "whole" && !lit.has(it.id)).map((it) => <circle key={it.id} cx={it.x} cy={it.u} r={size * 0.68} className="ct-missed" />)}
      {again && <circle key={shown} cx={again.x} cy={again.u} r={size * 0.7} className="ct-again" />}
      {broken.map((m) => {
        const it = at.get(m.id!)!;
        return (
          <g key={m.id} transform={`translate(${it.x + size * 0.36} ${it.u - size * 0.4})`} className="ct-cross">
            <circle r="1.6" />{m.slip ? <text y="0.82" textAnchor="middle">?</text> : <path d="M-0.62,-0.62 L0.62,0.62 M0.62,-0.62 L-0.62,0.62" />}
          </g>
        );
      })}
      {found.map((m) => { const it = at.get(m.id!)!; return <Badge key={m.id} x={it.x + size * 0.4} y={it.u - size * 0.46} n={m.n!} cued={m.cued} light={light} />; })}
      {face.length > 0 && <g>{face.map((v, i) => <rect key={i} x={-W / 2 + (i * W) / face.length + 0.12} y={D / 2 + 1} width={W / face.length - 0.24} height="1.7" rx=".5" className="ct-face" style={{ fillOpacity: 0.09 + (0.91 * v) / most }} />)}</g>}
    </svg>
  );
});

/** What the marks mean. `for`: only the ones these rounds have. */
export function TableKey({ sessions, className }: { sessions: SessionJson[]; className?: string }) {
  const any = (f: (s: SessionJson) => boolean) => sessions.some(f), light = sessions.every((s) => s.settings.cueMode === "light");
  const mark = (draw: JSX.Element) => <svg viewBox="-2.7 -2.7 5.4 5.4" aria-hidden="true" className="ct-key size-[22px] shrink-0">{draw}</svg>;
  const row: [boolean, JSX.Element, string][] = [
    [true, mark(<Badge x={0} y={0} n={1} light={light} />), "Found, in this order"],
    [any((s) => !!s.near.cuedFinds && s.near.cuedFinds.left + s.near.cuedFinds.right > 0), mark(<Badge x={0} y={0.1} n={2} cued light={light} />), "Found after a hint"],
    [any((s) => s.near.leftHits + s.near.rightHits < s.near.leftTotal + s.near.rightTotal), mark(<circle r="2" className="ct-missed" />), "Never found"],
    [any((s) => s.near.fpChipLeft + s.near.fpChipRight > 0), mark(<g className="ct-cross"><circle r="2" /><path d="M-0.8,-0.8 L0.8,0.8 M0.8,-0.8 L-0.8,0.8" /></g>), "Broken one touched"],
    [any((s) => (s.near.possibleSlips ?? 0) > 0), mark(<g className="ct-cross"><circle r="2" /><text y="0.95" textAnchor="middle" style={{ fontSize: "2.8px" }}>?</text></g>), "Maybe a slip of the hand"],
    [any((s) => !!s.head.attention?.length), <svg key="f" viewBox="0 0 30 10" aria-hidden="true" className="ct-key h-[10px] w-[30px] shrink-0">{[0.15, 0.5, 1].map((o, i) => <rect key={i} x={i * 10 + 0.5} width="9" height="10" rx="2.5" className="ct-face" style={{ fillOpacity: o }} />)}</svg>, "Where they faced, longest is brightest"],
  ];
  return <ul className={cn("m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-[15px] text-muted-foreground", className)}>{row.filter(([on]) => on).map(([, draw, words]) => <li key={words} className="flex items-center gap-2">{draw}{words}</li>)}</ul>;
}

// Your search, drawn over the table from above: a line through the lamps in the order you found them, with their
// numbers, and a dashed ring round each one still waiting.
import type { Item } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { Overhead } from "./table-view";

export function SearchPath({ place, order, shown, items, label }: { place: Overhead; order: number[]; shown: number; items: Item[]; label: string }) {
  const at = (id: number) => place.at.get(id) ?? { x: 0, y: 0, r: 0 }, k = Math.max(0.8, Math.min(1.5, place.w / 560));
  const path = order.slice(0, shown), found = new Set(order), done = shown >= order.length;
  return (
    <svg viewBox={`0 0 ${place.w} ${place.h}`} className="pointer-events-none absolute inset-0 size-full" role="img" aria-label={label} data-shown={shown}>
      {path.slice(1).map((id, i) => {
        const a = at(path[i]), b = at(id), len = Math.hypot(b.x - a.x, b.y - a.y) || 1, cut = (p: { r: number }) => (p.r * 0.55) / len;
        const line = { x1: a.x + (b.x - a.x) * cut(a), y1: a.y + (b.y - a.y) * cut(a), x2: b.x - (b.x - a.x) * cut(b), y2: b.y - (b.y - a.y) * cut(b), pathLength: 1 };
        return <g key={id} className="step-draws"><line {...line} stroke="#2a1140" strokeOpacity=".6" strokeWidth={5.5 * k} strokeLinecap="round" /><line {...line} stroke="#ffb11a" strokeWidth={2.4 * k} strokeLinecap="round" /></g>;
      })}
      {path.map((id, i) => {
        const p = at(id), r = 10.5 * k;
        return (
          <g key={id} className="fades" transform={`translate(${p.x + p.r * 0.86} ${p.y - p.r * 0.86})`}>
            <circle r={r} fill="#2a1140" stroke="#ffb11a" strokeWidth={1.4 * k} />
            <text textAnchor="middle" dy=".36em" fontSize={12.5 * k} fontWeight="700" fill="#ffffff">{i + 1}</text>
          </g>
        );
      })}
      {done && items.filter((it) => it.kind === "whole" && !found.has(it.id)).map((it) => {
        const p = at(it.id);
        return <g key={it.id} className="fades missed"><circle cx={p.x} cy={p.y} r={p.r * 1.42} fill="none" stroke="#2a1140" strokeOpacity=".7" strokeWidth={6 * k} /><circle cx={p.x} cy={p.y} r={p.r * 1.42} fill="none" stroke="#ffffff" strokeWidth={2.8 * k} strokeDasharray={`${6 * k} ${5 * k}`} strokeLinecap="round" /></g>;
      })}
    </svg>
  );
}

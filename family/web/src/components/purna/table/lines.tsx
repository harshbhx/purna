// Line halving, if the therapist asks for it: five lines, and you mark the middle of each. Where you mark shows how far
// your sense of "centre" has moved. A mark can be corrected: tap a marked line again, or take the last one back.
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { FeelLevel } from "@/lib/feel-neglect";
import type { BisectLine } from "../../../../../../Assets/Scripts/Core/Bisect";
import type { Side } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { D, W } from "./drawing";

/** A point on the drawing in its own coordinates (cm). */
function point(e: MouseEvent<SVGSVGElement>): { x: number; y: number } | null {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
const reach = (l: BisectLine, x: number) => Math.max(l.x0 - 4, Math.min(l.x1 + 4, x));

export interface LinesKeys { key: (e: KeyboardEvent) => boolean }

export function Lines({ lines, side, neglect, large, onMark, undone, keys }: {
  lines: BisectLine[]; side: Side; neglect: FeelLevel; large: boolean; onMark: (index: number, x: number) => void;
  /** Where the mark that was just taken back had been: the marker starts there again. */
  undone: number | null;
  /** The page hands its key presses over while the lines are up. */
  keys: { current: LinesKeys | null };
}) {
  const now = lines.findIndex((l) => l.mark === null), line = now >= 0 ? lines[now] : null;
  const [marker, setMarker] = useState<number | null>(null);
  const from = useRef<number | null>(null);
  from.current = undone;
  // Each new line starts its marker at alternating ends, so the starting point can't pull the answer.
  useEffect(() => {
    if (line) setMarker(from.current ?? (now % 2 === 0 ? line.x0 : line.x1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
  keys.current = {
    key: (e) => {
      if (!line) return false;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const step = (e.shiftKey ? 0.2 : 1) * (e.key === "ArrowLeft" ? -1 : 1);
        setMarker((m) => reach(line, (m ?? line.x0) + step));
        return true;
      }
      if ((e.key === "Enter" || e.key === " ") && marker !== null) { onMark(now, reach(line, marker)); return true; }
      return false;
    },
  };
  /** The line a tap is meant for: a marked line it lands on, else the current one. */
  const meant = (y: number) => {
    let best = now, d = line ? Math.abs(line.u - y) : 2.5;
    lines.forEach((l, i) => { const e = Math.abs(l.u - y); if (l.mark !== null && e < Math.min(2.5, d)) { best = i; d = e; } });
    return best;
  };
  const strong = neglect === "strong", far = strong ? 0.62 : 0.5;
  return (
    <svg viewBox={`${-W / 2 - 5} ${-D / 2 - 3} ${W + 10} ${D + 6}`} className="m-auto block h-auto max-h-full w-full cursor-crosshair select-none"
      onClick={(e) => { const p = point(e), i = p ? meant(p.y) : -1; if (p && i >= 0) onMark(i, reach(lines[i], p.x)); }}
      onMouseMove={(e) => { const p = point(e); if (p && line) setMarker(reach(line, p.x)); }}>
      <rect x={-W / 2} y={-D / 2} width={W} height={D} rx="2" fill="#2a1a12" />
      {lines.map((l, i) => (
        <g key={i} opacity={i === now ? 1 : l.mark !== null ? 0.6 : 0.12}>
          <line x1={l.x0} x2={l.x1} y1={l.u} y2={l.u} stroke="#f6ede1" strokeWidth={large ? 0.9 : 0.6} strokeLinecap="round" />
          {l.mark !== null && <line x1={l.mark} x2={l.mark} y1={l.u - 1.6} y2={l.u + 1.6} stroke="#ffb347" strokeWidth=".5" />}
        </g>
      ))}
      {line && marker !== null && (
        <g pointerEvents="none">
          <line x1={marker} x2={marker} y1={line.u - 2.4} y2={line.u + 2.4} stroke="#ffb347" strokeWidth=".45" />
          <circle cx={marker} cy={line.u - 3} r=".7" fill="#ffb347" />
        </g>
      )}
      {neglect !== "off" && (
        <>
          <defs>
            <linearGradient id="lines-fade" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
              <stop offset="0" stopColor="#120d0a" stopOpacity={strong ? 0.95 : 0.75} />
              <stop offset={far - 0.25} stopColor="#120d0a" stopOpacity={strong ? 0.8 : 0.4} />
              <stop offset={far} stopColor="#120d0a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x={-W / 2} y={-D / 2} width={W} height={D} fill="url(#lines-fade)" pointerEvents="none" />
        </>
      )}
    </svg>
  );
}

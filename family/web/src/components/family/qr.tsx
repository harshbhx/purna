// A link as a square code, made on this device and drawn as one path: night on white, with the quiet edge scanners need.
import { encode } from "uqr";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

/** The dark squares as one SVG path, a run at a time. */
export function qrPath(text: string): { d: string; size: number } {
  const { data, size } = encode(text, { ecc: "M", border: 4 });
  let d = "";
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let run = 1;
      while (row[x + run]) run++;
      d += `M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
  });
  return { d, size };
}

export function Qr({ text, label, className }: { text: string; label: string; className?: string }) {
  const { d, size } = useMemo(() => qrPath(text), [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={cn("block aspect-square w-full rounded-[22px] bg-white", className)}>
      <path fill="#fff" d={`M0 0h${size}v${size}h-${size}z`} /><path data-qr fill="#2a1140" d={d} />
    </svg>
  );
}

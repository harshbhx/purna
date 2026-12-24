// The pictures for what a family can notice. Most are things from the breakfast table (lib/kit.ts); the sleeve is drawn to
// sit beside them: the same light from the left, the same soft shadow, and the missed sleeve as an outline, the way a
// missed petal is.
import { useId } from "react";
import { Cut } from "@/components/site/cut";
import { KIT, type KitName } from "@/lib/kit";
import type { NoticedKind } from "@/lib/types";
import { cn } from "@/lib/utils";

const CUTS: Partial<Record<NoticedKind, KitName>> = { plate: "plate", bumped: "mug", person: "glasses", reading: "book", pills: "pills" };

/** `h`: how tall its box is, in pixels. */
export function NoticedPicture({ kind, h, className }: { kind: Exclude<NoticedKind, "none">; h: number; className?: string }) {
  const cut = CUTS[kind];
  return cut ? <Fit name={cut} h={h} className={className} /> : <span aria-hidden="true" className={cn("grid place-items-center", className)} style={{ height: h }}><Sweater h={h} /></span>;
}

/** A thing from the kit, whole, in the middle of a box this tall and as wide as it's allowed; its shadow falls outside. */
export function Fit({ name, h, className }: { name: KitName; h: number; className?: string }) {
  const [l, t, r, b] = KIT[name].box, w = Math.round((h * (r - l)) / (b - t));
  return <span aria-hidden="true" className={cn("grid grid-cols-[minmax(0,1fr)] place-items-center", className)} style={{ height: `var(--h, ${h}px)` }}><Cut name={name} sizes={`${Math.round(w * 1.2)}px`} className="max-w-full" style={{ width: `calc(var(--h, ${h}px) * ${(w / h).toFixed(3)})` }} /></span>;
}

function Sweater({ h }: { h: number }) {
  const id = useId();
  const wool = `url(#${id}w)`, dark = "#4a2a6b";
  return (
    <svg viewBox="8 8 104 94" width={Math.round((h * 104) / 94)} height={h} className="overflow-visible">
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stopColor="#cdb6ee" /><stop offset=".55" stopColor="#a987da" /><stop offset="1" stopColor="#8a66c2" /></linearGradient>
        <filter id={`${id}s`} x="-30%" y="-20%" width="180%" height="170%"><feDropShadow dx="5" dy="6" stdDeviation="4.5" floodColor="#2a1140" floodOpacity=".3" /></filter>
      </defs>
      {/* The sleeve nobody noticed. */}
      <path d="M36 18 L12 52 Q9 57 13.500 60 L24 67 Q28 69 31 64.500 L36 56" fill="none" stroke={dark} strokeWidth="2.200" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />
      <g filter={`url(#${id}s)`}>
        <path d="M36 17 Q44 11.500 49 11 Q60 19 71 11 Q76 11.500 84 17 L108 51 Q111 56 106.500 59 L96 66 Q92 68.500 89 64 L83 54 L84 95 Q84 100 79 100 L41 100 Q36 100 36 95 Z" fill={wool} />
        <path d="M83 54 L80 33" stroke={dark} strokeOpacity=".28" strokeWidth="1.600" strokeLinecap="round" fill="none" />
        <path d="M36.400 91.500 L83.900 91.500 L84 95 Q84 100 79 100 L41 100 Q36 100 36 95 Z M94.200 67 L108.800 57.500 Q110.500 54.500 108 51 L105.300 47.200 L90 58.500 L89 64 Q91.500 68 94.200 67 Z" fill={dark} fillOpacity=".34" />
        <path d="M49 11 Q60 19 71 11 Q69.500 24 60 24.500 Q50.500 24 49 11 Z" fill={dark} />
        <path d="M46.500 11.600 Q49 28 60 28 Q71 28 73.500 11.600" fill="none" stroke="#ffffff" strokeOpacity=".5" strokeWidth="2.600" />
      </g>
    </svg>
  );
}

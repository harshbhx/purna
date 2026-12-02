import { useId } from "react";
import { cn } from "@/lib/utils";

const BOWL = "M6 38h52c-3 11-13 18-26 18S9 49 6 38z";

/** The diya mark, always alive: the flame lights when the page opens, then sways and flickers; its glow breathes;
 *  and every few seconds a sheen of lamplight crosses the clay from right to left, the way Purna brings light back
 *  to the left side. Every change is slow and smooth (no flashes). Still with reduced motion (styles.css: .diya-mark). */
export function DiyaMark({ className, animated = true }: { className?: string; animated?: boolean }) {
  const id = "dm" + useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-7 overflow-visible", animated && "diya-mark", className)}>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#FFB547" stopOpacity=".7" />
          <stop offset=".55" stopColor="#F59E0B" stopOpacity=".22" />
          <stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}h`}>
          <stop offset="0" stopColor="#F97316" stopOpacity=".28" />
          <stop offset="1" stopColor="#F97316" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD27A" />
          <stop offset=".55" stopColor="#FFA632" />
          <stop offset="1" stopColor="#F07A1A" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E2672A" />
          <stop offset="1" stopColor="#A63A12" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" x2="1">
          <stop offset="0" stopColor="#FFE6B8" stopOpacity="0" />
          <stop offset=".5" stopColor="#FFE6B8" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFE6B8" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}k`}><path d={BOWL} /></clipPath>
      </defs>
      <circle className="dm-halo" cx="32" cy="30" r="34" fill={`url(#${id}h)`} />
      <circle className="dm-glow" cx="32" cy="22" r="22" fill={`url(#${id}g)`} />
      <g className="dm-flame">
        <path d="M32 6c5 9 9 14 9 20a9 9 0 0 1-18 0c0-6 4-11 9-20z" fill={`url(#${id}f)`} />
        <path className="dm-core" d="M32 16c2.4 4.6 4 7.4 4 10.4a4 4 0 0 1-8 0c0-3 1.6-5.8 4-10.4z" fill="#FFF1C9" />
      </g>
      <path d={BOWL} fill={`url(#${id}c)`} />
      <path d="M50 38h9l-3 3h-7z" fill="#C2410C" />
      <path d="M9 39.5h46" stroke="#FFC98A" strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" />
      <g clipPath={`url(#${id}k)`}>
        <rect className="dm-sheen" x="58" y="34" width="22" height="26" fill={`url(#${id}s)`} />
      </g>
    </svg>
  );
}

export function Logo({ className, deva = true, tone = "default", size = "md" }: { className?: string; deva?: boolean; tone?: "default" | "light"; size?: "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <DiyaMark className={size === "lg" ? "size-9" : undefined} />
      <span className={cn("display font-semibold", size === "lg" ? "text-[26px]" : "text-[21px]", tone === "light" ? "text-night-foreground" : "text-foreground")}>Purna</span>
      {deva && <span lang="hi" className={cn("font-deva", size === "lg" ? "text-[20px]" : "text-[17px]", tone === "light" ? "text-night-muted" : "text-muted-foreground")}>पूर्ण</span>}
    </span>
  );
}

// Two things seen from above, drawn to stand among the ones from the kit (lib/kit.ts): the same light from the left, the same
// soft shadow. A chair, for where to sit, and a clock, for when.
import { useId } from "react";
import type { KitName } from "@/lib/kit";

/** What stands beside each piece of advice for families (`families.help` in lib/site-text), on /for-families and on the family's page. */
export const TIPS: readonly (KitName | "chair" | "clock")[] = ["chair", "daisy", "glasses", "clock", "mug", "book"];

const Shadow = ({ id }: { id: string }) => <filter id={id} x="-30%" y="-30%" width="180%" height="180%"><feDropShadow dx="8" dy="10" stdDeviation="8" floodColor="#1a0a2a" floodOpacity=".4" /></filter>;

/** It faces right: its back is on the outer side, and whoever sits on it looks at the person beside them. */
export function Chair({ className }: { className?: string }) {
  const id = useId(), wood = `url(#${id}w)`;
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d99a5b" /><stop offset=".45" stopColor="#b36c33" /><stop offset="1" stopColor="#7c431c" /></linearGradient>
        <radialGradient id={`${id}c`} cx=".38" cy=".34" r=".8"><stop offset="0" stopColor="#dccbf6" /><stop offset=".6" stopColor="#b79be3" /><stop offset="1" stopColor="#8f6dc7" /></radialGradient>
        <Shadow id={`${id}s`} />
      </defs>
      <g filter={`url(#${id}s)`}>
        <path d="M66 33C70 24 80 26 84 38M66 167C70 176 80 174 84 162" fill="none" stroke={wood} strokeWidth="9" strokeLinecap="round" />
        {/* The spindles, and the rail they hold. */}
        {[-58, -35, -12, 12, 35, 58].map((y) => <path key={y} d={`M${30 + Math.abs(y) * 0.32} ${100 + y * 1.02}L80 ${100 + y * 0.82}`} stroke="#8f5226" strokeWidth="6.500" strokeLinecap="round" />)}
        <path d="M60 24C34 40 20 68 20 100S34 160 60 176" fill="none" stroke={wood} strokeWidth="15" strokeLinecap="round" />
        <path d="M100 34H150C172 34 184 60 184 100S172 166 150 166H100C78 166 70 140 70 100S78 34 100 34Z" fill={wood} />
      </g>
      <path d="M104 47H146C162 47 171 68 171 100S162 153 146 153H104C90 153 83 132 83 100S90 47 104 47Z" fill={`url(#${id}c)`} />
      <circle cx="127" cy="100" r="5" fill="#7a57b3" fillOpacity=".55" />
    </svg>
  );
}

/** A quarter past three, on a clock that has all its hours. */
export function Clock({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a3a80" /><stop offset=".5" stopColor="#3b1f58" /><stop offset="1" stopColor="#241036" /></linearGradient>
        <radialGradient id={`${id}f`} cx=".36" cy=".32" r=".85"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#efe7da" /></radialGradient>
        <Shadow id={`${id}s`} />
      </defs>
      <circle cx="100" cy="100" r="90" fill={`url(#${id}r)`} filter={`url(#${id}s)`} />
      <circle cx="100" cy="100" r="77" fill={`url(#${id}f)`} />
      <g stroke="#2a1140" strokeLinecap="round" fill="none">
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M100 ${i % 3 ? 33 : 32}V${i % 3 ? 38 : 45}`} strokeWidth={i % 3 ? 4 : 7} transform={`rotate(${i * 30} 100 100)`} />)}
        <path d="M100 100L133 108" strokeWidth="9" /><path d="M100 100H156" strokeWidth="6" />
      </g>
      <path d="M112 116L74 66" stroke="#ffb11a" strokeWidth="3.500" strokeLinecap="round" /><circle cx="100" cy="100" r="7.500" fill="#ffb11a" />
    </svg>
  );
}

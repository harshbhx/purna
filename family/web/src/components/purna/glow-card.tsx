// A card that catches the light where the pointer is: a soft pool of lamplight follows the cursor across it.
// Original, after the spotlight-card idea (React Bits, Aceternity). Still with reduced motion; no effect on touch.
import { useRef, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

export function GlowCard({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        if (reduce || e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
        ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className={cn("glow-card lamp-edge relative overflow-hidden shadow-[var(--raise)]", className)}
    >
      {children}
    </div>
  );
}

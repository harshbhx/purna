// Words in front of the dimmed table: the pause, how a round felt, the sound check. They come up under a finger that has just pressed
// something else, or is still on a lamp, so nothing on them can be pressed in the first moment (lib/twice).
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { TWICE_MS } from "@/lib/twice";
import { cn } from "@/lib/utils";

export function Over({ id, role, labelled, described, lang, tight = false, onKeyDown, children }: { id?: string; role?: string; labelled?: string; described?: string; lang?: string; /** There's more to show than usual. */ tight?: boolean; onKeyDown?: (e: KeyboardEvent) => void; children: ReactNode }) {
  const [steady, setSteady] = useState(false);
  useEffect(() => { const late = window.setTimeout(() => setSteady(true), TWICE_MS); return () => clearTimeout(late); }, []);
  return (
    <div id={id} role={role} aria-labelledby={labelled} aria-describedby={described} lang={lang} onKeyDown={onKeyDown} className="absolute inset-0 z-20 animate-[fade-in_.3s_ease-out] overflow-y-auto bg-[rgb(23_10_38/0.84)]">
      <div className={cn("flex min-h-full flex-col items-center justify-center gap-4 px-5 py-8 text-center tiny:gap-3 tiny:px-3 tiny:py-4", tight && "py-4", !steady && "pointer-events-none")}>{children}</div>
    </div>
  );
}

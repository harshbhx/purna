// Words in front of the dimmed table: the pause, how a round felt, the sound check.
import type { KeyboardEvent, ReactNode } from "react";

export function Over({ id, role, labelled, described, lang, onKeyDown, children }: { id?: string; role?: string; labelled?: string; described?: string; lang?: string; onKeyDown?: (e: KeyboardEvent) => void; children: ReactNode }) {
  return (
    <div id={id} role={role} aria-labelledby={labelled} aria-describedby={described} lang={lang} onKeyDown={onKeyDown} className="absolute inset-0 z-20 animate-[fade-in_.3s_ease-out] overflow-y-auto bg-[rgb(23_10_38/0.84)]">
      <div className="flex min-h-full flex-col items-center justify-center gap-4 px-5 py-8 text-center tiny:gap-3 tiny:px-3 tiny:py-4">{children}</div>
    </div>
  );
}

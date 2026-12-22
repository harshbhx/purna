// The header for the working pages (the family's page, the therapist's page, a round): the name, then the page's own controls.
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";

export function AppHeader({ children, wide = false }: { children?: ReactNode; wide?: boolean }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background">
      <div className={cn("wrap flex min-h-[68px] items-center justify-between gap-3 py-2", wide && "max-w-[1400px]")}>
        <a href="/" className="shrink-0 rounded-lg no-underline" aria-label="Purna, home"><Logo /></a>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">{children}</div>
      </div>
    </header>
  );
}

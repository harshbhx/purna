// The header for the app pages (family dashboard, therapist view, docs, /play): a frosted bar with a lamplit
// hairline, and the diya that's always alive.
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader({ children, wide = false }: { children?: ReactNode; wide?: boolean }) {
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0 no-print">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-flame/45 to-transparent" />
      <div className={`mx-auto flex min-h-16 ${wide ? "max-w-[1280px]" : "max-w-5xl"} items-center justify-between gap-3 px-4 py-2 sm:px-5`}>
        <a href="/" className="rounded-xl no-underline" aria-label="Purna home"><Logo deva={false} /></a>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-2">{children}<ThemeToggle /></div>
      </div>
    </header>
  );
}

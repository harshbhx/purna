// The header for the app pages (family dashboard, therapist view, docs, /play): the same island of glass as the
// landing, with the diya that's always alive, and the page's own controls on the right.
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function AppHeader({ children, wide = false }: { children?: ReactNode; wide?: boolean }) {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 no-print sm:px-5 sm:pt-4">
      <div className={`island is-raised relative mx-auto flex min-h-[60px] ${wide ? "max-w-[1280px]" : "max-w-5xl"} items-center justify-between gap-3 rounded-[30px] py-1.5 pr-2 pl-4 sm:pl-5`}>
        <a href="/" className="shrink-0 rounded-full no-underline" aria-label="Purna home"><Logo deva={false} /></a>
        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-1.5">{children}<ThemeToggle /></div>
      </div>
    </header>
  );
}

// Marketing header: a floating bar. Clear over the sky at the top; once you scroll it turns to frosted glass with a
// lamplit hairline. The diya in the logo is always alive (logo.tsx). On phones the links fold into a menu.
import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#read", label: "Reading a session" },
  { href: "#families", label: "Families" },
  { href: "#therapists", label: "Therapists" },
  { href: "/play", label: "Try it" },
  { href: "/docs", label: "Docs" },
];

export function SiteHeader({ onExample }: { onExample: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <div className={cn(
        "relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 rounded-2xl px-3 transition-[background,box-shadow,border-color] duration-500 sm:px-4",
        scrolled ? "glass shadow-[0_18px_40px_-26px_var(--shade)]" : "border border-transparent",
      )}>
        {scrolled && <span aria-hidden="true" className="pointer-events-none absolute inset-x-10 -bottom-px h-px bg-gradient-to-r from-transparent via-flame/60 to-transparent" />}
        <a href="#top" className="rounded-xl no-underline"><Logo /><span className="sr-only">, back to top</span></a>
        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="rounded-xl px-3 py-2 text-[15px] text-muted-foreground no-underline transition-colors hover:bg-[color-mix(in_oklch,var(--foreground)_6%,transparent)] hover:text-foreground">{l.label}</a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <Button asChild variant="outline" size="sm"><a href="#code" className="no-underline">I have a code</a></Button>
          <Button size="sm" onClick={onExample}>See an example</Button>
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Open menu"><Menu /></Button>
            </DialogTrigger>
            <DialogContent className="top-3 translate-y-0 data-[state=open]:animate-[fade-in_160ms_ease-out]">
              <DialogTitle className="sr-only">Menu</DialogTitle>
              <DialogDescription className="sr-only">Links to each part of the page</DialogDescription>
              <Logo />
              <nav aria-label="Mobile" className="flex flex-col">
                {LINKS.map((l) => (
                  <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-border py-3.5 text-lg font-medium text-foreground no-underline last:border-0">{l.label}</a>
                ))}
              </nav>
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="outline"><a href="#code" onClick={() => setOpen(false)} className="no-underline">I have a code</a></Button>
                <Button onClick={() => { setOpen(false); onExample(); }}>See an example</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}

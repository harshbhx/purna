// The landing's header: a floating island of glass with a lamplit rim. A small lamp hangs over the link for the part
// of the page you're reading and glides to the next one as you scroll (or to the one under the pointer); a thread of
// lamplight along the bottom fills from left to right as you read. The diya in the logo is always alive.
// On phones the links open in a full sheet.
import { Menu } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { LANDING } from "@/lib/landing-text";
import type { Lang } from "@/lib/i18n";
import { LanguageButton } from "./language";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const HREFS = ["#how", "#read", "#families", "#therapists", "/play", "/docs"] as const;
const linksFor = (lang: Lang) => {
  const n = LANDING[lang].nav;
  const labels = [n.how, n.read, n.families, n.therapists, n.tryIt, n.docs];
  return HREFS.map((href, i) => ({ href, label: labels[i] }));
};
const SECTIONS = HREFS.filter((h) => h.startsWith("#")).map((h) => h.slice(1));

/** Which of the linked sections is under the middle of the screen, if any. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = window.innerHeight / 2;
        let found: string | null = null;
        for (const id of SECTIONS) {
          const r = document.getElementById(id)?.getBoundingClientRect();
          if (r && r.top <= mid && r.bottom >= mid) { found = id; break; }
        }
        setCurrent(found);
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
  return current;
}

export function SiteHeader({ onExample, lang = "en", onLang }: { onExample: () => void; lang?: Lang; onLang?: (l: Lang) => void }) {
  const t = LANDING[lang];
  const LINKS = linksFor(lang);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const current = useCurrentSection();
  const nav = useRef<HTMLElement>(null);
  const lamp = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 12);
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      });
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);

  // The hanging lamp: over the hovered link, else over the section being read, else hidden.
  const target = hover ?? (current ? `#${current}` : null);
  const place = useCallback(() => {
    const el = lamp.current, wrap = nav.current;
    if (!el || !wrap) return;
    const a = target ? wrap.querySelector<HTMLAnchorElement>(`a[href="${target}"]`) : null;
    if (!a) { el.style.opacity = "0"; return; }
    const r = a.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    el.style.opacity = "1";
    el.style.transform = `translateX(${r.left - w.left}px)`;
    el.style.width = `${r.width}px`;
  }, [target]);
  useLayoutEffect(place, [place]);
  useEffect(() => { window.addEventListener("resize", place); return () => window.removeEventListener("resize", place); }, [place]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className={cn(
        "island relative mx-auto flex h-[60px] max-w-6xl items-center justify-between gap-3 rounded-full pr-2 pl-4 transition-[background-color,box-shadow,border-color] duration-500 sm:pl-5",
        scrolled ? "is-raised" : "",
      )}>
        <a href="#top" className="shrink-0 rounded-full no-underline"><Logo /><span className="sr-only">, back to top</span></a>

        <nav ref={nav} aria-label="Main" className="relative hidden items-center lg:flex" onMouseLeave={() => setHover(null)}>
          <span ref={lamp} aria-hidden="true" className="nav-lamp pointer-events-none absolute inset-y-0 left-0 opacity-0">
            <span className="nav-lamp-bar" />
            <span className="nav-lamp-pool" />
          </span>
          {LINKS.map((l) => {
            const on = current !== null && l.href === `#${current}`;
            return (
              <a key={l.href} href={l.href} onMouseEnter={() => setHover(l.href)} onFocus={() => setHover(l.href)} onBlur={() => setHover(null)}
                aria-current={on ? "true" : undefined}
                className={cn("relative z-[1] rounded-full px-3 py-2 text-[15px] whitespace-nowrap no-underline transition-colors duration-300", on || hover === l.href ? "text-foreground" : "text-muted-foreground")}>
                {l.label}
              </a>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
          {onLang && <LanguageButton lang={lang} onChange={onLang} labelClass="sr-only 2xl:not-sr-only" />}
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden rounded-full 2xl:inline-flex"><a href="#code" className="no-underline">{t.haveCode}</a></Button>
          <Button size="sm" className="rounded-full px-4" onClick={onExample}>{t.nav.example}</Button>
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          {onLang && <LanguageButton lang={lang} onChange={onLang} compact welcome={false} />}
          <ThemeToggle />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full" aria-label={t.nav.menu}><Menu /></Button>
            </DialogTrigger>
            <DialogContent className="sheet top-0 left-0 flex h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col gap-8 rounded-none border-0 p-6 data-[state=open]:animate-[fade-in_180ms_ease-out]">
              <DialogTitle className="sr-only">Menu</DialogTitle>
              <DialogDescription className="sr-only">Links to each part of the page</DialogDescription>
              <Logo size="lg" />
              <nav aria-label="Mobile" className="flex flex-col">
                {LINKS.map((l, i) => (
                  <a key={l.href} href={l.href} onClick={() => setOpen(false)} style={{ animationDelay: `${60 + i * 45}ms` }}
                    className="sheet-link display block border-b border-border py-4 text-[30px] font-semibold text-foreground no-underline">
                    {l.label}
                  </a>
                ))}
              </nav>
              <div className="mt-auto grid grid-cols-2 gap-2">
                <Button asChild variant="outline" size="lg"><a href="#code" onClick={() => setOpen(false)} className="no-underline">{t.haveCode}</a></Button>
                <Button size="lg" onClick={() => { setOpen(false); onExample(); }}>{t.nav.example}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 -bottom-px h-px overflow-hidden rounded-full">
          <span ref={bar} className="read-thread block h-full w-full origin-left" style={{ transform: "scaleX(0)" }} />
        </span>
      </div>
    </header>
  );
}

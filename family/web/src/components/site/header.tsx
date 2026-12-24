// The header on every public page: the name, where you can go, the language, and one button that starts a round.
import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getKey } from "@/lib/api";
import { startHref } from "@/lib/start";
import { cn } from "@/lib/utils";
import { MOVES } from "./home/moves";
import { LanguageList, LanguageMenu } from "./language-menu";
import { useSite } from "./site";

export type NavId = "families" | "therapists" | "science" | "devices" | "about" | "guides" | "help" | "home";

export function SiteHeader({ at, film = false }: { at?: NavId; film?: boolean }) {
  const { t } = useSite();
  const [down, setDown] = useState(false), [open, setOpen] = useState(false);
  // Read after the page is up: the page is also drawn ahead of time, where there's no browser to ask.
  const [paired, setPaired] = useState(false), [start, setStart] = useState("/play");
  useEffect(() => {
    setPaired(getKey() !== null);
    setStart(startHref());
    const from = film && window.matchMedia?.(MOVES).matches ? 140 : 8, on = () => setDown(window.scrollY > from);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links: { id: NavId | "how"; href: string; label: string }[] = [
    { id: "how", href: "/#how", label: t.nav.how },
    { id: "families", href: "/for-families", label: t.nav.families },
    { id: "therapists", href: "/for-therapists", label: t.nav.therapists },
    { id: "science", href: "/science", label: t.nav.science },
    { id: "devices", href: "/devices", label: t.nav.devices },
  ];
  const page = paired ? t.nav.yours : t.nav.code;
  return (
    <header className={cn("site-header no-print sticky top-0 z-40 w-full border-b transition-[background-color,translate] duration-300", film && !down ? "on-marigold border-transparent !bg-transparent" : "bg-background", down ? "border-border" : "border-transparent")}>
      <div className="wrap flex h-[72px] items-center gap-2 md:h-[84px]">
        <a href="/" aria-label={t.nav.home} className="mr-auto shrink-0 rounded-xl no-underline lg:mr-7"><Logo tone={film && !down ? "marigold" : "default"} className="h-[34px] max-[359px]:h-[27px] md:h-[38px]" /></a>
        <nav aria-label={t.nav.main} className="mr-auto hidden items-center gap-0.5 lg:flex">
          {links.map((l) => (
            <a key={l.id} href={l.href} aria-current={l.id === at ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-2.5 text-[17px] whitespace-nowrap text-foreground no-underline transition-colors hover:bg-foreground/7", l.id === at && "bg-petal font-semibold")}>
              {l.label}
            </a>
          ))}
        </nav>
        <LanguageMenu className="hidden lg:block" />
        <Button asChild variant="ghost" className="hidden xl:inline-flex"><a href="/family">{page}</a></Button>
        {/* On a phone whose page is made half as large again there's room for the name and the menu, and Start is in there. */}
        <Button asChild className="max-sm:px-4.5 max-[359px]:px-3 max-[359px]:text-[15.5px] tiny:hidden"><a href={start}>{t.nav.start}</a></Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="-mr-2 lg:hidden" aria-label={t.nav.menu}><Menu className="!size-7" /></Button>
          </DialogTrigger>
          <DialogContent className="top-0 left-0 h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 gap-7 rounded-none p-5 pt-[19px] data-[state=open]:animate-[fade-in_160ms_ease-out] sm:p-8">
            <DialogTitle className="sr-only">{t.nav.menu}</DialogTitle>
            <DialogDescription className="sr-only">{t.nav.main}</DialogDescription>
            <Logo className="h-[34px]" />
            <nav aria-label={t.nav.menu} className="flex flex-col">
              {[...links, { id: "about", href: "/about", label: t.nav.about }, { id: "help", href: "/docs", label: t.nav.help }, { id: "page", href: "/family", label: page }].map((l) => (
                <a key={l.id} href={l.href} aria-current={l.id === at ? "page" : undefined} onClick={() => setOpen(false)} className="display border-b border-border py-3 text-[27px] leading-tight font-bold text-foreground no-underline aria-[current]:text-link">{l.label}</a>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-6 pb-2">
              <div><p className="m-0 mb-3 text-[17px] font-semibold">{t.lang.h}</p><LanguageList flat /></div>
              <Button asChild size="xl"><a href={start}>{t.hero.start}</a></Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </header>
  );
}

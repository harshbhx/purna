// The header on every public page: the name, where you can go, and one button that starts a round. Over the home page's
// night picture it has no background; once you scroll, or on any other page, it sits on the page's own colour.
import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/purna/logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getKey } from "@/lib/api";
import { startHref } from "@/lib/start";
import { cn } from "@/lib/utils";
import { LanguageSelect } from "./language-select";
import { useSite } from "./site";

export type NavId = "families" | "therapists" | "devices" | "about" | "home";

export function SiteHeader({ at, over = false }: { at?: NavId; over?: boolean }) {
  const { t } = useSite();
  const [down, setDown] = useState(false);
  const [open, setOpen] = useState(false);
  const [paired] = useState(() => getKey() !== null);
  useEffect(() => {
    const on = () => setDown(window.scrollY > 16);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const links: { id: NavId | "how"; href: string; label: string }[] = [
    { id: "how", href: "/#how", label: t.nav.how },
    { id: "families", href: "/for-families", label: t.nav.families },
    { id: "therapists", href: "/for-therapists", label: t.nav.therapists },
    { id: "devices", href: "/devices", label: t.nav.devices },
    { id: "about", href: "/about", label: t.nav.about },
  ];
  const family = paired ? t.nav.yours : t.nav.code;
  const night = over && !down;
  return (
    <header className="sticky top-0 z-40 w-full">
      <div className={cn("border-b transition-colors duration-300", night ? "band-night border-transparent !bg-transparent" : "border-border bg-background")}>
        <div className="wrap flex h-[68px] items-center gap-4 md:h-[76px]">
          <a href="/" aria-label={t.nav.home} className="mr-auto shrink-0 rounded-lg no-underline lg:mr-4"><Logo tone={night ? "light" : "default"} /></a>
          <nav aria-label={t.nav.main} className="mr-auto hidden items-center lg:flex">
            {links.map((l) => (
              <a key={l.id} href={l.href} aria-current={l.id === at ? "page" : undefined}
                className={cn("rounded-lg px-3 py-2.5 text-[16px] whitespace-nowrap text-foreground no-underline decoration-2 underline-offset-[6px] hover:underline", l.id === at && "underline decoration-flame")}>
                {l.label}
              </a>
            ))}
          </nav>
          <a href="/family" className="hidden rounded-lg px-2 py-2.5 text-[16px] whitespace-nowrap text-foreground no-underline decoration-2 underline-offset-[6px] hover:underline xl:block">{family}</a>
          <Button asChild variant={night ? "flame" : "default"}><a href={startHref()} className="no-underline">{t.nav.start}</a></Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2 lg:hidden" aria-label={t.nav.menu}><Menu className="!size-6" /></Button>
            </DialogTrigger>
            <DialogContent className="top-0 left-0 h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 gap-6 rounded-none border-0 p-5 pt-4 data-[state=open]:animate-[fade-in_160ms_ease-out]">
              <DialogTitle className="sr-only">{t.nav.menu}</DialogTitle>
              <DialogDescription className="sr-only">{t.nav.main}</DialogDescription>
              <Logo />
              <nav aria-label={t.nav.menu} className="flex flex-col">
                {[...links, { id: "help", href: "/docs", label: t.nav.help }, { id: "code", href: "/family", label: family }].map((l) => (
                  <a key={l.id} href={l.href} onClick={() => setOpen(false)} className="border-b border-border py-3.5 text-[22px] font-semibold text-foreground no-underline">{l.label}</a>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-4 pb-2">
                <LanguageSelect id="menu-language" />
                <Button asChild size="lg"><a href={startHref()} className="no-underline">{t.hero.start}</a></Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}

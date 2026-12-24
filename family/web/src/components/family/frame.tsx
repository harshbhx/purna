// The family's page as an app: the name and the language on top, the four places to go (along the bottom on a phone, in the
// top bar on a wide screen), and the safety lines at the foot of every one.
import { Stethoscope, Sun, UsersRound } from "lucide-react";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Logo, Mark } from "@/components/brand/flower";
import { LanguageMenu } from "@/components/site/language-menu";
import { TellEveryone } from "@/components/site/tell-everyone";
import { useSite } from "@/components/site/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TABS, type Tab } from "@/lib/family-place";
import { useT } from "@/lib/i18n";
import { useStart } from "@/lib/start";
import { cn } from "@/lib/utils";
import { useApp } from "./app";

const Petals = ({ className }: { className?: string }) => <Mark tone="plain" small className={className} />;
const ICONS: Record<Tab, ComponentType<{ className?: string }>> = { today: Sun, rounds: Petals, therapist: Stethoscope, family: UsersRound };

export function Frame({ tab, news, children }: { tab: Tab; /** Something new on the therapist's tab, in words. */ news: string | null; children: ReactNode }) {
  const t = useT(), { t: site, lang } = useSite(), { demo, to } = useApp(), start = useStart();
  const [down, setDown] = useState(false);
  useEffect(() => {
    const on = () => setDown(window.scrollY > 6);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // What's new is a dot to the eye, and comes after the name of the tab for a screen reader.
  const dot = (x: Tab, where: string) => x === "therapist" && news && <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-full bg-danger", where)} />;
  const said = (x: Tab) => x === "therapist" && news && <span className="sr-only">, {news}</span>;
  return (
    <div id="dash" lang={lang} className="min-h-dvh bg-background">
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}
        className="sr-only z-[60] rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground no-underline focus:not-sr-only focus:fixed focus:top-4 focus:left-4">{site.nav.skip}</a>
      <TellEveryone />
      <header className={cn("no-print sticky top-0 z-40 border-b bg-background transition-colors duration-200", down ? "border-border" : "border-transparent")}>
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-2 px-5 md:px-8 lg:h-[84px] tiny:h-auto tiny:flex-wrap tiny:px-4 tiny:py-1.5">
          <a href="/" aria-label={site.nav.home} className="shrink-0 rounded-xl py-2 no-underline"><Logo className="h-[32px] lg:h-[38px] tiny:hidden" /><Mark small className="hidden size-9 tiny:block" /></a>
          {demo && <Badge id="demo-badge" variant="warn" className="ml-2 px-3.5 py-1.5 text-[17px] max-[359px]:ml-0 max-[359px]:px-2.5 max-[359px]:text-[15px]">{t.example}</Badge>}
          <nav aria-label={t.yourPage} className="mx-auto hidden items-center gap-1 lg:flex">
            {TABS.map((x) => (
              <a key={x} href={to(x)} aria-current={x === tab ? "page" : undefined}
                className={cn("flex min-h-12 items-center rounded-full px-5 text-[18px] leading-tight text-foreground no-underline outline-none transition-colors hover:bg-foreground/7 focus-visible:outline-3 focus-visible:outline-ring", x === tab && "bg-petal font-semibold")}>
                {t.tabs[x]}{dot(x, "ml-2")}{said(x)}
              </a>
            ))}
          </nav>
          <LanguageMenu className="ml-auto lg:ml-0 [&>button]:h-12" />
          <Button asChild size="lg" className="hidden lg:inline-flex"><a href={start.href}>{t.start}</a></Button>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1280px] px-3 pt-3 outline-none md:px-6 lg:pt-6">{children}</main>
      <footer className="mx-auto flex max-w-[1280px] flex-col gap-5 px-6 pt-12 pb-[124px] text-[17px] text-muted-foreground md:px-10 lg:flex-row lg:items-start lg:gap-14 lg:pb-14">
        <p className="m-0 max-w-[34ch] border-l-4 border-marigold pl-4 font-semibold text-foreground">{site.footer.emergency}</p>
        <p className="m-0 max-w-[44ch] lg:mr-auto">{site.footer.line}</p>
        <p className="m-0 flex flex-wrap gap-x-6 gap-y-1 *:inline-flex *:min-h-12 *:items-center lg:-mt-2.5 lg:shrink-0 lg:flex-nowrap">
          <a href="/docs">{site.footer.links.help}</a><a href="/docs/safety">{site.footer.links.safety}</a><a href="/docs/privacy">{site.footer.links.privacy}</a>
        </p>
      </footer>
      <nav aria-label={t.yourPage} className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="m-0 mx-auto flex max-w-[600px] list-none px-1 py-1.5">
          {TABS.map((x) => {
            const Icon = ICONS[x], on = x === tab;
            return (
              <li key={x} className="flex-auto basis-0">
                <a href={to(x)} aria-current={on ? "page" : undefined} data-tab={x}
                  className="flex min-h-[62px] flex-col items-center justify-center gap-[5px] rounded-2xl text-[17px] leading-none tracking-[-0.01em] text-foreground no-underline outline-none focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                  <span className={cn("grid h-[34px] w-[62px] place-items-center rounded-full transition-colors duration-200", on ? "bg-marigold text-[#2a1140]" : "text-muted-foreground")}><span className="relative"><Icon className="size-[25px]" />{dot(x, "absolute -top-1 -right-1.5 border-2 border-background")}</span></span>
                  <span className={cn(on && "font-bold")}>{t.tabs[x]}{said(x)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** The title of a tab. It takes the focus when the tab opens, so a screen reader says where you are. */
export function TabTitle({ children, sub, className }: { children: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("px-3 pt-4 pb-6 md:px-4 lg:pt-6 lg:pb-8", className)}>
      <h1 id="tab-h" tabIndex={-1} className="display m-0 text-[clamp(40px,5.4vw,68px)] leading-[1.02] text-balance outline-none">{children}</h1>
      {sub && <div className="mt-2.5 text-[19px] text-muted-foreground md:text-[21px]">{sub}</div>}
    </div>
  );
}

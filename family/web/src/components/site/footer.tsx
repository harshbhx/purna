// The foot of every page. On the public pages one last invitation comes first; the help pages and the family's page use the
// plain version. The safety lines are here on every page, in the reader's language.
import { useEffect, useState, type CSSProperties } from "react";
import { Flower, Logo } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import { REPO } from "@/lib/facts";
import { flowerFrom } from "@/lib/flower";
import { startHref } from "@/lib/start";
import { applyTheme, useResolvedTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { LanguageMenu } from "./language-menu";
import { useSite } from "./site";
import { useSeen } from "./parts";

export function SiteFooter({ plain = false }: { plain?: boolean }) {
  const { t } = useSite();
  const l = t.footer.links;
  const cols: { title: string; links: [string, string][] }[] = [
    { title: t.footer.product, links: [["/play", l.start], ["/paper", l.paper], ["/family", l.code], ["/for-families", l.families], ["/for-therapists", l.therapists], ["/devices", l.devices]] },
    { title: t.footer.learn, links: [["/guides", l.guides], ["/science", l.science], ["/results", l.results], ["/docs", l.help], ["/docs/carers", l.carers], ["/docs/safety", l.safety]] },
    { title: t.footer.company, links: [["/about", l.about], ["/pilot", l.pilot], ["/partners", l.partners], ["/testers", l.testers], ["/updates", l.updates], ["/brand", l.brand], ["/about#contact", l.contact], [REPO, l.source]] },
    { title: t.footer.legal, links: [["/trust", l.trust], ["/docs/privacy", l.privacy], ["/docs/terms", l.terms], ["/docs/security", l.security], ["/docs/accessibility", l.access]] },
  ];
  return (
    <>
      {!plain && <Closing />}
      <footer className="on-night no-print overflow-clip">
        <div className="wrap grid gap-x-12 gap-y-11 pt-12 pb-10 md:gap-y-14 md:pt-20 md:pb-14 lg:grid-cols-[1.1fr_2.2fr]">
          <div className="flex max-w-[38ch] flex-col items-start gap-5 md:gap-6">
            <a href="/" aria-label={t.nav.home} className="rounded-xl no-underline"><Logo tone="night" className="h-11" /></a>
            <p className="display m-0 text-[25px] leading-[1.15] font-bold text-balance">{t.tagline}</p>
            <p className="m-0 text-[17px] text-muted-foreground">{t.footer.line}</p>
            <p className="m-0 border-l-4 border-marigold pl-4 text-[17px] font-semibold">{t.footer.emergency}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 sm:gap-x-8">
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h2 className="m-0 font-sans text-[17px] font-semibold tracking-normal text-white">{c.title}</h2>
                <ul className="m-0 mt-3 flex list-none flex-col p-0">
                  {c.links.map(([href, label]) => <li key={href + label}><a href={href} className="inline-block py-1.5 text-[17px] text-muted-foreground no-underline decoration-marigold underline-offset-[5px] hover:text-white hover:underline">{label}</a></li>)}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="wrap">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-5 border-t border-border py-7 text-[16px] text-muted-foreground">
            <p className="m-0 mr-auto max-w-[60ch]">© 2026 Harsh Bhanushali. {t.footer.made}. {t.footer.rights}</p>
            <ThemeChoice />
            <LanguageMenu up wordy />
          </div>
        </div>
      </footer>
    </>
  );
}

/** One last invitation: the flower opens, both sides, as it comes into view. */
function Closing() {
  const { t } = useSite();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [start, setStart] = useState("/play");
  useEffect(() => setStart(startHref()), []);
  return (
    <section aria-labelledby="close-h" className="no-print px-3 pt-6 pb-3 md:px-4 md:pb-4">
      <div ref={ref} className="panel on-marigold">
        <div className="wrap grid items-center gap-x-10 gap-y-10 py-12 md:min-h-[600px] md:py-16 lg:grid-cols-[1.12fr_1fr]">
          <div className="max-w-[34rem] lg:max-w-none">
            <h2 id="close-h" className="display m-0 max-w-[11ch] text-[clamp(46px,7vw,100px)] text-balance">{t.close.h}</h2>
            <p className="m-0 mt-5 text-[20px] md:mt-6 md:text-[21px]">{t.close.b}</p>
            <Button asChild size="xl" className="mt-8 md:mt-9"><a href={start}>{t.hero.start}</a></Button>
          </div>
          <div aria-hidden="true" className="pointer-events-none mx-auto w-full max-w-[236px] md:max-w-[420px] lg:max-w-none" style={{ "--each": "150ms", "--wait": "250ms" } as CSSProperties}>
            {seen ? <Flower petals={flowerFrom(4, 4, 4, 4)} ground="marigold" blooms className="aspect-square" /> : <div className="aspect-square" />}
          </div>
        </div>
      </div>
    </section>
  );
}

function ThemeChoice() {
  const { t } = useSite();
  const now = useResolvedTheme();
  return (
    <fieldset className="m-0 inline-flex h-12 items-center gap-1 rounded-full border-2 border-input/55 p-[3px]">
      <legend className="sr-only">{t.footer.theme}</legend>
      {([["light", t.footer.light], ["dark", t.footer.dark]] as [Theme, string][]).map(([v, label]) => (
        <label key={v} className={cn("flex h-full cursor-pointer items-center rounded-full px-4 text-[16px] has-focus-visible:outline-3 has-focus-visible:outline-ring", now === v ? "bg-white/16 text-white" : "text-muted-foreground hover:text-white")}>
          <input type="radio" name="theme" value={v} checked={now === v} onChange={() => applyTheme(v)} className="sr-only" />{label}
        </label>
      ))}
    </fieldset>
  );
}

// The foot of every page. On the public pages it opens with the table fully lit and one last Start button; the help pages
// and the family page use the plain version. The safety lines are here on every page, in the reader's language.
import { useResolvedTheme, applyTheme, type Theme } from "@/lib/theme";
import { FACTS } from "@/lib/facts";
import { Logo } from "@/components/purna/logo";
import { Button } from "@/components/ui/button";
import { startHref } from "@/lib/start";
import { cn } from "@/lib/utils";
import { LanguageSelect } from "./language-select";
import { TALL } from "./lamp-table";
import { useSite } from "./site";

export function SiteFooter({ plain = false }: { plain?: boolean }) {
  const { t } = useSite();
  const l = t.footer.links;
  const cols: { title: string; links: [string, string][] }[] = [
    { title: t.footer.product, links: [[startHref(), l.start], ["/devices", l.devices], ["/for-families", l.families], ["/for-therapists", l.therapists], ["/family", l.code]] },
    { title: t.footer.help, links: [["/docs#safety", l.safety], ["/docs#carers", l.carers], ["/docs#therapists", l.guide], ["/docs#measures", l.numbers], ["/docs#report", l.report]] },
    { title: t.footer.purna, links: [["/about", l.about], [FACTS.video, l.film], ["/docs#research", l.research], ["https://github.com/harshbhx/purna", l.source], ["/docs#privacy", l.privacy], ["/docs#terms", l.terms], ["/docs#accessibility", l.access]] },
  ];
  return (
    <footer className="band-night no-print">
      {!plain && (
        <div className="relative isolate overflow-hidden">
          <picture aria-hidden="true">
            <source media={TALL} type="image/avif" srcSet="/media/table/tall/whole.avif" />
            <source media={TALL} srcSet="/media/table/tall/whole.webp" />
            <source type="image/avif" srcSet="/media/table/wide/whole.avif" />
            <img src="/media/table/wide/whole.webp" alt="" loading="lazy" decoding="async" className="absolute top-0 left-0 -z-10 h-[calc(100%+8px)] w-full max-w-none object-cover object-bottom" />
          </picture>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-linear-to-b from-transparent to-[var(--wood-950)]" />
          <div className="wrap flex min-h-[620px] flex-col items-start pt-24 pb-72 md:min-h-[660px] md:pt-28">
            <h2 className="display m-0 max-w-[13ch] text-[clamp(40px,6.4vw,76px)] leading-[1.02] text-balance">{t.close.h}</h2>
            <Button asChild variant="flame" size="xl" className="mt-9"><a href={startHref()} className="no-underline">{t.hero.start}</a></Button>
          </div>
        </div>
      )}
      <div className={cn("wrap grid gap-x-10 gap-y-12 pb-12 lg:grid-cols-[1.15fr_2fr]", plain ? "pt-14" : "pt-10")}>
        <div className="flex max-w-[40ch] flex-col gap-5">
          <a href="/" aria-label={t.nav.home} className="w-fit rounded-lg no-underline"><Logo tone="light" /></a>
          <p className="m-0 text-[16px] text-muted-foreground">{t.footer.line}</p>
          <p className="m-0 text-[16px] font-semibold text-foreground">{t.footer.emergency}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="m-0 text-[16px] font-semibold tracking-normal">{c.title}</h2>
              <ul className="m-0 mt-3 flex list-none flex-col p-0">
                {c.links.map(([href, label]) => <li key={href + label}><a href={href} className="inline-block py-1.5 text-[16px] text-muted-foreground no-underline underline-offset-4 hover:text-foreground hover:underline">{label}</a></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-border">
        <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-4 py-6 text-[15px] text-muted-foreground">
          <p className="m-0 mr-auto">© 2026 Harsh Bhanushali. {t.footer.rights}</p>
          <ThemeChoice />
          <LanguageSelect id="footer-language" />
        </div>
      </div>
    </footer>
  );
}

function ThemeChoice() {
  const { t } = useSite();
  const now = useResolvedTheme();
  return (
    <fieldset className="m-0 inline-flex h-11 items-center gap-1 rounded-xl border border-input p-1">
      <legend className="sr-only">{t.footer.theme}</legend>
      {([["light", t.footer.light], ["dark", t.footer.dark]] as [Theme, string][]).map(([v, label]) => (
        <label key={v} className={cn("flex h-full cursor-pointer items-center rounded-lg px-3 text-[15px] has-focus-visible:outline-3 has-focus-visible:outline-ring", now === v ? "bg-muted text-foreground" : "text-muted-foreground")}>
          <input type="radio" name="theme" value={v} checked={now === v} onChange={() => applyTheme(v)} className="sr-only" />{label}
        </label>
      ))}
    </fieldset>
  );
}

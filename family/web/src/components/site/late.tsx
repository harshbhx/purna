// For a page that has no words until its scripts run (a round, the family's page, the therapist's), when they don't come. The
// build puts this in the page's file in every language, where nobody sees it (scripts/site.ts). public/theme.js takes out the one
// this device reads, sees to the button, and opens the page by itself once everything it needs is there.
import { Logo } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/lang";
import type { SiteText } from "@/lib/site-text";
import { en } from "@/lib/site-text/en";
import { es } from "@/lib/site-text/es";
import { fr } from "@/lib/site-text/fr";
import { gu } from "@/lib/site-text/gu";
import { hi } from "@/lib/site-text/hi";
import { pt } from "@/lib/site-text/pt";

const SAID: Record<Lang, SiteText> = { en, es, fr, pt, hi, gu };

export function Late() {
  return (
    <template id="late">
      <main className="wrap py-6">
        <a href="/" aria-label="Purna" className="mb-[12vh] inline-block rounded-xl no-underline"><Logo className="h-[38px]" /></a>
        {Object.entries(SAID).map(([lang, t]) => (
          <div key={lang} lang={lang}>
            <h1 className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{t.broken.h}</h1>
            <p role="alert" className="m-0 mt-6 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{t.broken.b}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button type="button" size="xl" data-again={t.code.opening}>{t.offline.again}</Button>
              <Button asChild size="xl" variant="outline"><a href="/">{t.missing.home}</a></Button>
            </div>
          </div>
        ))}
      </main>
    </template>
  );
}

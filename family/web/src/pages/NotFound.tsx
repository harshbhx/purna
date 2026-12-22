// The page for any address that doesn't exist. Served with HTTP 404 by the Worker's static assets.
import { PageHead } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";

export function NotFound() {
  const { t } = useSite();
  const m = t.missing;
  return (
    <SiteFrame plain>
      <div className="min-h-[60vh]">
        <PageHead h={m.h} lede={m.lede}>
          <Button asChild size="lg"><a href="/" className="no-underline">{m.home}</a></Button>
          <Button asChild size="lg" variant="outline"><a href="/play" className="no-underline">{t.footer.links.start}</a></Button>
        </PageHead>
        <p className="wrap -mt-8 mb-24 text-[17px] text-muted-foreground"><span className="block max-w-[58ch]">{m.link}</span></p>
      </div>
    </SiteFrame>
  );
}

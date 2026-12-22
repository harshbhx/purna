// The page for any address that doesn't exist. Served with HTTP 404 by the Worker's static assets.
import { Flower } from "@/components/brand/flower";
import { PageHead } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { flowerFrom } from "@/lib/flower";
import { useResolvedTheme } from "@/lib/theme";

export function NotFound() {
  const { t } = useSite(), m = t.missing, dark = useResolvedTheme() === "dark";
  return (
    <SiteFrame plain>
      <div className="wrap grid min-h-[70vh] items-center gap-x-16 gap-y-10 py-16 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <PageHead bare h={m.h} lede={m.lede}>
            <Button asChild size="xl"><a href="/">{m.home}</a></Button>
            <Button asChild size="xl" variant="outline"><a href="/play">{t.footer.links.start}</a></Button>
          </PageHead>
          <p className="m-0 mt-10 max-w-[58ch] text-[18px] text-muted-foreground">{m.link}</p>
        </div>
        <Flower petals={flowerFrom(0, 4, 0, 4)} ground={dark ? "night" : "light"} className="mx-auto aspect-square max-w-[380px]" />
      </div>
    </SiteFrame>
  );
}

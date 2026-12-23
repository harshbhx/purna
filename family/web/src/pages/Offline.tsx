// What stands in for a page that can't be reached: kept on devices where someone practises, and shown by the service worker
// (web/sw.js). The one thing that still works is a round, so that's the button.
import { Flower } from "@/components/brand/flower";
import { PageHead } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { flowerFrom } from "@/lib/flower";
import { useResolvedTheme } from "@/lib/theme";

export function Offline() {
  const { t } = useSite(), dark = useResolvedTheme() === "dark";
  return (
    <SiteFrame plain>
      <div className="wrap grid min-h-[70vh] items-center gap-x-16 gap-y-10 py-16 lg:grid-cols-[1.4fr_1fr]">
        <PageHead bare h={t.offline.h} lede={t.offline.lede}>
          <Button asChild size="xl"><a href="/play">{t.footer.links.start}</a></Button>
          {/* The same address again: whatever they were looking for. */}
          <Button asChild size="xl" variant="outline"><a href="">{t.offline.again}</a></Button>
        </PageHead>
        <Flower petals={flowerFrom(4, 4, 4, 4)} ground={dark ? "night" : "light"} className="mx-auto aspect-square max-w-[380px]" />
      </div>
    </SiteFrame>
  );
}

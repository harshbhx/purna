// For families: what they see after a round, how to start the first one, and the questions families ask.
import { CodeForm } from "@/components/site/code-form";
import { PageHead, Section, H2, Midline } from "@/components/site/parts";
import { FamilyPreview } from "@/components/site/previews";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { setKey } from "@/lib/api";
import { startHref } from "@/lib/start";

export function Families() {
  const { t } = useSite();
  const f = t.families;
  return (
    <SiteFrame at="families">
      <div className="wrap grid gap-x-16 gap-y-12 pt-14 pb-20 md:pt-20 md:pb-28 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <PageHead bare h={f.h} lede={f.lede}>
          <Button asChild size="xl"><a href={startHref()} className="no-underline">{t.hero.start}</a></Button>
          <Button asChild size="xl" variant="outline"><a href="/family#example" className="no-underline">{f.example}</a></Button>
        </PageHead>
        <FamilyPreview label={t.who.familyAlt} />
      </div>
      <Midline at={62} />
      <Section labelledBy="see-h">
        <H2 id="see-h">{f.seeH}</H2>
        <PointList points={f.points} />
      </Section>
      <Section id="first" labelledBy="first-h" tint>
        <H2 id="first-h">{f.firstH}</H2>
        <ol className="m-0 mt-12 grid list-none gap-x-10 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {f.first.map((s, i) => (
            <li key={s.t}>
              <span aria-hidden="true" className="display block text-[44px] leading-none text-link">{i + 1}</span>
              <h3 className="m-0 mt-4 text-[21px] leading-snug font-semibold">{s.t}</h3>
              <p className="m-0 mt-2 text-[17px] text-muted-foreground">{s.b}</p>
            </li>
          ))}
        </ol>
        <p className="m-0 mt-14 max-w-[70ch] rounded-2xl bg-danger-bg px-6 py-5 text-[18px] font-semibold text-danger">{f.emergency}</p>
        <p className="m-0 mt-6 text-[18px]"><a href="/docs#safety">{f.safety}</a></p>
      </Section>
      <Section id="faq" labelledBy="faq-h">
        <H2 id="faq-h">{f.faqH}</H2>
        <dl className="m-0 mt-10 border-t border-border">
          {f.faq.map((q) => (
            <div key={q.q} className="grid gap-x-12 gap-y-2 border-b border-border py-7 md:grid-cols-[1fr_1.35fr]">
              <dt className="text-[20px] leading-snug font-semibold">{q.q}</dt>
              <dd className="m-0 max-w-[60ch] text-[18px] text-muted-foreground">{q.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="code" labelledBy="code-h" tint>
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <H2 id="code-h">{t.code.h}</H2>
            <p className="m-0 mt-6 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground">{t.code.lede}</p>
          </div>
          <CodeForm onPaired={(k) => { setKey(k); location.assign("/family"); }} />
        </div>
      </Section>
    </SiteFrame>
  );
}

/** Points in two columns, each a plain heading and a line: no icons or boxes to decode. */
export function PointList({ points }: { points: { t: string; b: string }[] }) {
  return (
    <ul className="m-0 mt-12 grid list-none gap-x-16 gap-y-10 p-0 md:grid-cols-2">
      {points.map((p) => (
        <li key={p.t}>
          <h3 className="m-0 text-[22px] leading-snug font-semibold md:text-[24px]">{p.t}</h3>
          <p className="m-0 mt-2 max-w-[52ch] text-[18px] text-muted-foreground">{p.b}</p>
        </li>
      ))}
    </ul>
  );
}

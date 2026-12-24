// What's new, for people who use Purna: a diary with a picture for each entry, newest first. The newest one stands open; the
// others are a title and a line until somebody wants more. The code's own history is on GitHub.
import { H2, H3, PageHead, Panel, Plus } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { REPO } from "@/lib/facts";
import { UPDATES, type Update } from "@/lib/updates";
import { cn } from "@/lib/utils";

const Pic = ({ u, eager, className }: { u: Update; eager?: boolean; className?: string }) => (
  <picture>
    <source type="image/avif" srcSet={`/media/news/${u.pic}.avif`} />
    <img src={`/media/news/${u.pic}.webp`} alt="" width={480} height={320} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("block h-auto w-full object-cover outline-1 -outline-offset-1 outline-foreground/12", className)} />
  </picture>
);
const More = ({ u }: { u: Update }) => u.link && <p className="m-0 mt-6 text-[19px]"><a href={u.link.href}>{u.link.words}</a></p>;

/** The days, newest first, each with what came out on it. */
const DAYS = UPDATES.slice(1).reduce<{ day: string; when: string; list: Update[] }[]>((all, u) => { const last = all[all.length - 1]; if (last?.day === u.day) last.list.push(u); else all.push({ day: u.day, when: u.when, list: [u] }); return all; }, []);

export function Updates() {
  const now = UPDATES[0];
  return (
    <SiteFrame english plain>
      <PageHead h="What’s new" lede="Every change you can see, newest first." />
      <Panel on="petal" labelledBy="now-h">
        <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1.2fr_1fr]">
          <div className="max-lg:order-2">
            <p className="m-0 text-[19px]"><time dateTime={now.day}>{now.when}</time></p>
            <H2 id="now-h" className="mt-3">{now.title}</H2>
          </div>
          <Pic u={now} eager className="rounded-3xl md:rounded-[36px]" />
        </div>
        <ul className="m-0 mt-10 grid list-none gap-x-14 gap-y-8 p-0 md:mt-14 md:grid-cols-2 lg:grid-cols-3">{now.items.map((x) => <li key={x.t}><b className="block text-[21px] leading-snug font-semibold text-balance">{x.t}</b><span className="mt-1.5 block max-w-[42ch] text-[18px] text-pretty text-muted-foreground">{x.b}</span></li>)}</ul>
        <More u={now} />
      </Panel>
      <div className="wrap pt-14 pb-20 md:pt-24 md:pb-28">
        {DAYS.map((d) => (
          <section key={d.day} aria-labelledby={`d${d.day}`} className="grid gap-x-12 gap-y-3 max-lg:not-first:mt-11 lg:grid-cols-[210px_1fr] lg:border-t-2 lg:border-border lg:last-of-type:border-b-2">
            <h2 id={`d${d.day}`} className="display m-0 text-[24px] leading-[1.12] lg:sticky lg:top-32 lg:self-start lg:pt-9"><time dateTime={d.day}>{d.when.replace(/ \d{4}$/, "")}</time></h2>
            <ul className="m-0 list-none p-0">
              {d.list.map((u) => (
                <li key={u.title} className="border-t-2 border-border lg:first:border-t-0">
                  <details className="group">
                    <summary className="grid cursor-pointer list-none grid-cols-[92px_minmax(0,1fr)_36px] items-center gap-x-4 rounded-2xl py-4 tiny:grid-cols-[minmax(0,1fr)_36px] tiny:[&>picture]:hidden outline-none focus-visible:outline-3 focus-visible:outline-ring md:grid-cols-[210px_minmax(0,1fr)_36px] md:gap-x-9 md:py-6 [&::-webkit-details-marker]:hidden">
                      <Pic u={u} className="rounded-xl max-md:aspect-square md:rounded-[22px]" />
                      <span><H3 className="decoration-[3px] underline-offset-[5px] group-hover:underline max-md:!text-[21px] md:!text-[clamp(26px,2.5vw,34px)]">{u.title}</H3><span className="mt-1.5 block text-[18px] leading-snug text-pretty text-muted-foreground group-open:hidden max-md:hidden">{u.items[0].t}</span></span>
                      <Plus />
                    </summary>
                    <div className="pt-1 pb-9 md:pl-[246px]">
                      <ul className="m-0 flex max-w-[62ch] list-none flex-col gap-3.5 p-0 text-[18px] leading-[1.5] md:text-[19px]">{u.items.map((x) => <li key={x.t}><b className="font-semibold">{x.t}</b> <span className="text-muted-foreground">{x.b}</span></li>)}</ul>
                      <More u={u} />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="m-0 mt-12 text-[18px] text-muted-foreground lg:pl-[258px]">Every change to the code, with its reasons, is <a href={`${REPO}/pulls?q=is%3Apr+is%3Amerged`}>on GitHub</a>.</p>
      </div>
    </SiteFrame>
  );
}

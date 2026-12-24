// What's new, for people who use Purna. Newest first, in plain words; the code's own history is on GitHub.
import { PageHead, Panel, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { REPO } from "@/lib/facts";
import { UPDATES } from "@/lib/updates";

export function Updates() {
  const [now, ...before] = UPDATES;
  return (
    <SiteFrame english>
      <PageHead h="What’s new" lede="Every change you can see, newest first." />
      <Panel on="petal">
        <p className="m-0 text-[19px]"><time dateTime={now.day}>{now.when}</time></p>
        <h2 className="display m-0 mt-2 max-w-[18ch] text-[clamp(36px,4.8vw,64px)]">{now.title}</h2>
        <ul className="m-0 mt-9 grid list-none gap-x-14 gap-y-7 p-0 md:grid-cols-2">{now.items.map((x) => <li key={x.t}><b className="block text-[21px] font-semibold">{x.t}</b><span className="mt-1 block max-w-[48ch] text-[18px] text-muted-foreground">{x.b}</span></li>)}</ul>
        {now.link && <p className="m-0 mt-9 text-[20px]"><a href={now.link.href}>{now.link.words}</a></p>}
      </Panel>
      <Section>
        <ol className="m-0 list-none p-0">
          {before.map((u) => (
            <li key={u.day + u.title} className="grid gap-x-12 gap-y-4 border-t-2 border-border py-10 first:border-t-0 first:pt-0 lg:grid-cols-[230px_1fr]">
              <p className="m-0 text-[19px] text-muted-foreground"><time dateTime={u.day}>{u.when}</time></p>
              <div>
                <h2 className="display m-0 text-[clamp(28px,3vw,38px)]">{u.title}</h2>
                <ul className="m-0 mt-4 flex max-w-[64ch] list-none flex-col gap-3 p-0 text-[19px]">{u.items.map((x) => <li key={x.t}><b className="font-semibold">{x.t}</b> <span className="text-muted-foreground">{x.b}</span></li>)}</ul>
                {u.link && <p className="m-0 mt-5 text-[19px]"><a href={u.link.href}>{u.link.words}</a></p>}
              </div>
            </li>
          ))}
        </ol>
        <p className="m-0 mt-6 text-[18px] text-muted-foreground">Every change to the code, with its reasons, is <a href={`${REPO}/pulls?q=is%3Apr+is%3Amerged`}>on GitHub</a>.</p>
      </Section>
    </SiteFrame>
  );
}

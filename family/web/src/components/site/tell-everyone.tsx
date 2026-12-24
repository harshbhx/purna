// The one thing everybody has to be told, above everything else on the page (lib/tell-everyone.ts). Usually there's nothing.
import { Info } from "lucide-react";
import type { Lang } from "@/lib/lang";
import { TELL } from "@/lib/tell-everyone";
import { useSite } from "./site";

export function TellEveryone({ lang }: { /** The language of a page that has only one. */ lang?: Lang }) {
  const site = useSite(), l = lang ?? site.lang;
  if (!TELL) return null;
  return (
    <aside id="told" lang={l} className="on-night border-b border-night-line bg-night text-white">
      <div className="mx-auto flex max-w-[1280px] items-start gap-3.5 px-5 py-4 text-[18px] leading-normal md:px-8">
        <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-marigold" />
        <p className="m-0 max-w-[80ch]">{TELL.say[l]}{TELL.more && <> <a href={TELL.more.href} className="font-semibold text-marigold">{TELL.more.say[l]}</a></>}</p>
      </div>
    </aside>
  );
}

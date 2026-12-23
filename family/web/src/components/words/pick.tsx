// The languages of /words, each saying the same line of a round. Somebody finds theirs by reading it.
import { LANGS, type Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";

/** "Find the whole lamps." It's written here so the page needn't fetch five languages to show one line of each; a test holds
 *  these to the words a round says. */
export const SAYS: Record<Exclude<Lang, "en">, string> = {
  es: "Encuentra las lámparas enteras.", fr: "Trouvez les lampes entières.", pt: "Encontre as lamparinas inteiras.", hi: "साबुत दीये ढूँढिए।", gu: "આખા દીવા શોધો.",
};

export function Pick({ value, onPick }: { value: Lang | null; onPick: (l: Lang) => void }) {
  return (
    <div role="group" aria-label="The other language" className="flex flex-col gap-1.5">
      {LANGS.filter((l) => l.code !== "en").map((l) => {
        const on = l.code === value;
        return (
          <button key={l.code} type="button" data-lang={l.code} aria-pressed={on} onClick={() => onPick(l.code)}
            className={cn("flex min-h-[68px] cursor-pointer flex-col gap-x-6 gap-y-0.5 rounded-[26px] px-6 py-3.5 text-left sm:flex-row sm:items-baseline sm:justify-between outline-none transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring md:px-7", on ? "bg-marigold text-[#2a1140]" : "bg-muted text-foreground hover:bg-petal dark:hover:bg-night-raised")}>
            <span lang={l.code} className="display text-[21px] leading-[1.25] xl:text-[25px]">{SAYS[l.code as keyof typeof SAYS]}</span>
            <span className={cn("text-[17px]", !on && "text-muted-foreground")}><span lang={l.code}>{l.name}</span><span className="sr-only">, {l.english}</span></span>
          </button>
        );
      })}
    </div>
  );
}

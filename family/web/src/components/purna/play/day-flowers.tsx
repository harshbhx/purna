// How today was, where a sitting ends: a flower for every round so far, the oldest first, and under them the minutes in words. It shows
// what there was. Nothing here says how much is left to do.
import { Flower } from "@/components/brand/flower";
import { flowerOfCard } from "@/lib/flower";
import { foundWords, STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import type { SessionCard } from "@/lib/types";

export function DayFlowers({ rounds, says, lang, id = "play-today" }: { /** Today's, the oldest first. */ rounds: SessionCard[]; says: string; lang: Lang; id?: string }) {
  return (
    <div className="flex flex-col gap-3">
      {rounds.length > 1 && (
        // One row of up to eight, on a small phone too: they make room for each other.
        <ul id="day-flowers" aria-label={STRINGS[lang].tabs.today} className="m-0 grid list-none gap-2.5 p-0" style={{ gridTemplateColumns: `repeat(${Math.min(8, rounds.length)}, minmax(0, 48px))` }}>
          {rounds.map((c) => <li key={c.id} className="aspect-square"><Flower petals={flowerOfCard(c)} label={foundWords(c, lang)} className="[&_path[fill=none]]:[stroke-width:2]" /></li>)}
        </ul>
      )}
      <p id={id} className="m-0 max-w-[40ch] text-[17px] leading-snug text-night-muted">{says}</p>
    </div>
  );
}

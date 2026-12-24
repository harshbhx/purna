// Everyone at a glance, beside the list on a wide screen when no one is open: the first days and the latest as flowers,
// one sentence, how much they practised, and the one thing to know. Those with a reason to look come first.
import { Flower } from "@/components/brand/flower";
import { callThem, daysPlayed } from "@/lib/clinic";
import { ends, headline } from "@/lib/findings";
import { fmtDate } from "@/lib/format";
import { minuteWords, practised } from "@/lib/practice";
import { toCard } from "@/lib/session";
import { BUD, flowerOfAll } from "./first-look";
import { Days } from "./parts";
import { inOrder, signalFor, SignalLine, type Listed } from "./people";

const DAYS = 14;

export function Everyone({ people, onOpen }: { people: Listed[]; onOpen: (id: string) => void }) {
  const now = Date.now(), rows = inOrder(people).map((w) => ({ w, signal: signalFor(w) }));
  return (
    <div className="@container max-w-[1280px]"><table id="everyone" className="ce-table w-full border-collapse">
      <caption className="sr-only">Everyone on your list, those with a reason to look first. A name opens their page.</caption>
      <thead><tr className="text-left text-[15px] text-muted-foreground"><th scope="col" className="font-normal">First and latest days</th><th scope="col" className="font-normal">Who</th><th scope="col" className="font-normal @max-[880px]:hidden">Last {DAYS} days</th><th scope="col" className="font-normal">To know</th></tr></thead>
      <tbody>
        {rows.map(({ w: { person: p, data, away }, signal }) => {
          const ss = data?.sessions ?? [], pair = ends(ss, data?.before), played = daysPlayed(ss, DAYS, now);
          return (
            <tr key={p.id} onClick={() => onOpen(p.id)}>
              <td><span className="flex items-center gap-2.5">{(pair ? [pair.first, pair.now] : ss.length ? [[toCard(ss[0])]] : []).map((x, i) => <span key={i} className="size-15 shrink-0"><Flower petals={flowerOfAll(x)} ground="page" /></span>)}{!ss.length && <span className="size-15 shrink-0 opacity-60"><Flower petals={BUD} ground="page" /></span>}</span></td>
              <th scope="row" className="text-left font-normal">
                <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(p.id); }} className="ce-name display">{callThem(p)}</button>
                <span className="mt-0.5 block max-w-[46ch] text-[16px] leading-snug text-pretty text-muted-foreground tabular-nums">{ss.length ? headline(ss, data?.before).line : p.stopped ? "The family can let it work again, or send you a new link." : away ? "Couldn’t be reached just now." : data ? "No rounds yet." : "Opening…"}</span>
              </th>
              <td className="@max-[880px]:hidden">
                <Days played={played} n={DAYS} className="ce-days" />
                <span className="mt-1 block text-[15px] text-muted-foreground tabular-nums">{played.size ? `${played.size} day${played.size === 1 ? "" : "s"}, ${minuteWords(practised(ss, now)!.fortnight.minutes)}` : ss.length ? `The last on ${fmtDate(ss[0].startedAt)}` : ""}</span>
              </td>
              <td>{signal && <SignalLine signal={signal} />}</td>
            </tr>
          );
        })}
      </tbody>
    </table></div>
  );
}

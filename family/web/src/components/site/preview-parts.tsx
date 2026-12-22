// What the two previews show, drawn by the app's own components from the example rounds (npm run sample).
import { Replay } from "@/components/purna/replay";
import { SideBars } from "@/components/purna/side-bars";
import { TrendChart } from "@/components/purna/trend-chart";
import { fix, fmtDate } from "@/lib/format";
import { foundWords, LangContext, STRINGS } from "@/lib/i18n";
import { toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import demo from "../../../public/demo/sessions.json";
import { useSite } from "./site";

const rounds = (demo as unknown as SessionJson[]).slice().sort((a, b) => a.startedAt.localeCompare(b.startedAt));
const cards = rounds.map(toCard);
/** The families' example: the newest round with something still missed on the left. */
const shown = cards.slice().reverse().find((c) => c.leftHits < c.leftTotal)!;
/** The therapists' example: a round with a clear pattern, part of the left found late and part missed. */
const search = rounds.find((s) => s.near.leftHits === 3)!;

export function FamilyRound() {
  const { lang } = useSite();
  return (
    <LangContext.Provider value={lang}>
      <p className="m-0 text-[16px] text-muted-foreground">{fmtDate(shown.startedAt, { weekday: "long", day: "numeric", month: "long" }, lang)}</p>
      <p className="m-0 mt-2 text-[21px] leading-snug font-semibold md:text-[23px]">{foundWords(shown, lang)}</p>
      <div className="mt-6"><SideBars {...shown} big /></div>
      <div className="mt-7 border-t border-border pt-5"><TrendChart points={cards.map((c) => ({ date: c.startedAt, left: c.leftPct, right: c.rightPct }))} /></div>
    </LangContext.Provider>
  );
}

export function SearchReplay() {
  const { t, lang } = useSite();
  const n = search.near;
  const s = STRINGS[lang];
  const facts: [string, string][] = [
    [s.left, `${n.leftHits}/${n.leftTotal}`],
    [s.right, `${n.rightHits}/${n.rightTotal}`],
    [t.therapists.see[1].t, fix(n.coc)],
  ];
  return (
    <LangContext.Provider value={lang}>
      <Replay session={search} animate={false} />
      <dl className="m-0 mt-5 grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-6 border-t border-border pt-5 sm:gap-x-8">
        {facts.map(([k, v]) => (
          <div key={k}><dt className="text-[15px] text-muted-foreground">{k}</dt><dd className="m-0 mt-0.5 text-[24px] font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
    </LangContext.Provider>
  );
}

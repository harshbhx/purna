// What the family noticed at home, a strip of days for each thing, beside the days with a round. These are their own ticks,
// not a validated scale, and the page says so. A day they looked and noticed nothing is different from a day with no note.
import { daysBetween } from "@/lib/clinic";
import { fmtDate } from "@/lib/format";
import { dayKey, SEEN, SEEN_KINDS, twoWeeks } from "@/lib/noticed-weeks";
import type { NoticedDay, SessionJson } from "@/lib/types";

/** Four weeks. */
const DAYS = 28;

export function HomeNotes({ noticed, sessions, name, now = new Date() }: { noticed: NoticedDay[]; sessions: SessionJson[]; name: string; now?: Date }) {
  const by = new Map(noticed.map((n) => [n.day, new Set(n.kinds)])), days = Array.from({ length: DAYS }, (_, i) => dayKey(now, DAYS - 1 - i)), seen = days.filter((d) => by.has(d));
  if (!noticed.length) return <p className="m-0 rounded-[24px] bg-surface p-6 text-[17px]">The family hasn’t noted anything yet. On their page they can tick what they notice each day, such as food left on one side or a missed sleeve, and it shows up here beside the rounds.</p>;
  const w = twoWeeks(noticed, now), played = new Set(sessions.map((s) => dayKey(now, daysBetween(s.startedAt, now.getTime())))), date = (d: string) => fmtDate(d + "T12:00:00"), rows = SEEN_KINDS.filter((k) => days.some((d) => by.get(d)?.has(k)));
  const strip = (cls: (d: string) => string) => <span aria-hidden="true" className="ch-strip">{[0, 7, 14, 21].map((w) => <span key={w}>{days.slice(w, w + 7).map((d) => <i key={d} className={cls(d)} />)}</span>)}</span>;
  return (
    <div className="rounded-[24px] bg-surface p-5 sm:p-7">
      <table id="home-notes" className="ch-table w-full border-collapse text-[16px]">
        <caption className="sr-only">What the family of {name} noticed at home, by day, over the last four weeks.</caption>
        <thead><tr className="text-[15px] text-muted-foreground"><th scope="col" className="sr-only">Noticed</th><td aria-hidden="true"><span className="ch-dates">{[0, 7, 14, 21].map((i) => <span key={i}>{date(days[i])}</span>)}</span></td><th scope="col" className="text-right font-normal">Last 14 days</th><th scope="col" className="text-right font-normal">14 before</th></tr></thead>
        <tbody>
          {rows.map((k) => {
            const [a, b] = w.of(k);
            return <tr key={k} data-kind={k}><th scope="row" className="font-normal">{SEEN[k]}</th><td>{strip((d) => (by.get(d)?.has(k) ? "ch-on" : by.has(d) ? "ch-no" : "ch-none"))}<span className="sr-only">{days.filter((d) => by.get(d)?.has(k)).map(date).join(", ")}</span></td><td className="text-right font-semibold tabular-nums">{a} day{a === 1 ? "" : "s"}</td><td className="text-right text-muted-foreground tabular-nums">{b}</td></tr>;
          })}
          <tr className="ch-rest"><th scope="row" className="font-normal">Looked, and noticed nothing</th><td>{strip((d) => (by.get(d)?.has("none") ? "ch-calm" : by.has(d) ? "ch-no" : "ch-none"))}<span className="sr-only">{days.filter((d) => by.get(d)?.has("none")).map(date).join(", ")}</span></td><td className="text-right font-semibold tabular-nums">{w.of("none")[0]} day{w.of("none")[0] === 1 ? "" : "s"}</td><td className="text-right text-muted-foreground tabular-nums">{w.of("none")[1]}</td></tr>
          <tr className="ch-rest"><th scope="row" className="font-normal">Played a round</th><td>{strip((d) => (played.has(d) ? "ch-round" : "ch-none"))}<span className="sr-only">{days.filter((d) => played.has(d)).map(date).join(", ")}</span></td><td className="text-right font-semibold tabular-nums">{days.slice(14).filter((d) => played.has(d)).length} days</td><td className="text-right text-muted-foreground tabular-nums">{days.slice(0, 14).filter((d) => played.has(d)).length}</td></tr>
        </tbody>
      </table>
      <p className="m-0 mt-5 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[15px] text-muted-foreground">
        <span className="inline-flex items-center gap-2"><i aria-hidden="true" className="ch-key ch-on" />Noticed that day</span><span className="inline-flex items-center gap-2"><i aria-hidden="true" className="ch-key ch-no" />A note that day, without this</span><span className="inline-flex items-center gap-2"><i aria-hidden="true" className="ch-key ch-none" />No note</span>
      </p>
      <p className="m-0 mt-2 max-w-[80ch] text-[15px] text-muted-foreground">These are the family’s own notes, not a validated scale. They wrote something on {seen.length} of these 28 days{Math.abs(w.notes[0] - w.notes[1]) >= 4 ? `, ${w.notes[0]} of them in the last 14, so fewer ticks can also mean fewer notes` : ""}.</p>
    </div>
  );
}

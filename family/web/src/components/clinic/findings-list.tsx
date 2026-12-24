// What the rounds show: each finding in plain words, with a small drawing of its numbers, the rule it comes from, and the
// round that shows it. What to keep in mind while reading comes after, on its own ground.
import { Info } from "lucide-react";
import { TableItem } from "@/components/purna/table-items";
import { Term } from "@/components/purna/term";
import { Button } from "@/components/ui/button";
import { termBySlug } from "@/data/glossary";
import { findings, type Finding, type Picture } from "@/lib/findings";
import type { SessionCard, SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";

const side = (s: "L" | "R") => (s === "L" ? "var(--left)" : "var(--right)");

/** The numbers of a finding, drawn. The words beside it say the same, so it's hidden from screen readers. */
export function Drawn({ p }: { p: Picture }) {
  const box = (children: React.ReactNode, view = "0 0 120 76") => <svg viewBox={view} aria-hidden="true" className="cf-pic block h-auto w-full">{children}</svg>;
  if (p.kind === "sides") {
    const top = p.unit === "%" ? 100 : Math.max(p.left, p.right), words = (v: number) => (p.unit === "%" ? `${Math.round(v)}%` : `${v.toFixed(1)} s`);
    return box((["L", "R"] as const).map((s, i) => {
      const v = s === "L" ? p.left : p.right, x = 22 + i * 44, h = Math.max(2, (v / top) * 44);
      return <g key={s}><rect x={x} y={60 - 44} width="30" height="44" rx="4" className="cf-track" /><path d={bar(x, 60 - h, 30, h)} fill={side(s)} /><text x={x + 15} y={11} textAnchor="middle" className="cf-num">{words(v)}</text><text x={x + 15} y={73} textAnchor="middle" className="cf-word">{s === "L" ? "Left" : "Right"}</text></g>;
    }));
  }
  if (p.kind === "map") return box(<><rect x="-35" y="-22.5" width="70" height="45" rx="2.5" className="cf-table" /><line x1="0" x2="0" y1="-22.5" y2="22.5" className="cf-mid" />{p.items.map((i, k) => (i.found ? <circle key={k} cx={i.x} cy={i.u} r="1.05" className="cf-found" /> : <circle key={k} cx={i.x} cy={i.u} r="1.9" className="cf-lost" />))}</>, "-35.5 -23 71 46");
  if (p.kind === "rounds") {
    const n = p.marks.length, w = Math.min(20, 112 / n);
    return box(<>{p.marks.map((on, i) => <circle key={i} cx={60 + (i - (n - 1) / 2) * w} cy="34" r={Math.min(7.5, w * 0.4)} className={on ? "cf-on" : "cf-off"} />)}<text x="60" y="62" textAnchor="middle" className="cf-word">oldest to latest</text></>);
  }
  if (p.kind === "share") {
    const n = Math.min(24, p.of), on = Math.round((p.part / Math.max(1, p.of)) * n), per = 6;
    return box(<>{Array.from({ length: n }, (_, i) => <circle key={i} cx={20 + (i % per) * 16} cy={38 + (Math.floor(i / per) - (Math.ceil(n / per) - 1) / 2) * 16} r="5.4" className={i < on ? "cf-on" : "cf-off"} />)}</>);
  }
  if (p.kind === "gaps") return box((["L", "R"] as const).map((s, i) => <g key={s} transform={`translate(${32 + i * 56} 28)`}><g transform="scale(6)"><TableItem it={{ id: i, x: 0, u: 0, kind: "chipped", chip: s }} lit={false} /></g><text y="42" textAnchor="middle" className="cf-num">{s === "L" ? p.left : p.right}</text></g>));
  if (p.kind === "line") {
    const x = 60 + Math.max(-46, Math.min(46, (p.pct / 100) * 52 * 1.6));
    return box(<><line x1="8" x2="112" y1="40" y2="40" className="cf-line" /><line x1="60" x2="60" y1="28" y2="52" className="cf-mid2" /><line x1={x} x2={x} y1="24" y2="56" className="cf-mark" /><text x={x} y="17" textAnchor="middle" className="cf-num">{Math.round(Math.abs(p.pct))}%</text><text x="60" y="68" textAnchor="middle" className="cf-word">true middle</text></>);
  }
  const at = (v: number) => 14 + (Math.min(p.max, v) / p.max) * 92, words = (v: number) => (p.unit ? `${Math.round(v)}${p.unit}` : v.toFixed(2)), [a, b] = [at(p.from), at(p.to)], apart = Math.abs(a - b) > 26;
  return box(<><line x1="14" x2="106" y1="38" y2="38" className="cf-track-line" /><line x1={a} x2={b} y1="38" y2="38" className="cf-move" /><circle cx={a} cy="38" r="5" className="cf-from" /><circle cx={b} cy="38" r="6.5" className="cf-to" /><text x={a} y={apart ? 58 : 60} textAnchor="middle" className="cf-word">{words(p.from)}</text><text x={b} y="24" textAnchor="middle" className="cf-num">{words(p.to)}</text></>);
}
/** A bar with a round top, square where it stands. */
const bar = (x: number, y: number, w: number, h: number, r = Math.min(4, h)) => `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;

function Row({ f, onSee }: { f: Finding; onSee: (round: string) => void }) {
  const term = f.term ? termBySlug(f.term) : undefined;
  return (
    <li id={`finding-${f.id}`} className={cn("grid gap-x-5 gap-y-3 border-t-2 border-border py-5", f.picture ? "grid-cols-[104px_minmax(0,1fr)] sm:grid-cols-[124px_minmax(0,1fr)]" : "grid-cols-1")}>
      {f.picture && <div className="self-start"><Drawn p={f.picture} /></div>}
      <div className="min-w-0">
        <h3 className="m-0 font-sans text-[19px] leading-snug font-semibold tracking-normal">{f.title}</h3>
        <p className="m-0 mt-1 text-[16.5px] leading-normal tabular-nums">{f.numbers}</p>
        {f.read && <p className="m-0 mt-1.5 text-[16px] leading-normal text-muted-foreground">{f.read}</p>}
        <div className="no-print mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15.5px]">
          {f.round && <Button variant="link" className="see-finding h-auto min-h-8 px-0 text-[15.5px]" onClick={() => onSee(f.round!)}>See it in the search</Button>}
          <details className="cf-rule group open:basis-full">
            <summary className="flex min-h-8 cursor-pointer items-center underline decoration-1 underline-offset-4 hover:no-underline">The rule</summary>
            <p className="m-0 mt-1 max-w-[62ch] rounded-2xl bg-surface px-4 py-3 text-[15.5px] leading-normal">{f.rule}{term && <> More on <Term slug={term.slug}>{term.name.replace(/ \(.*/, "").toLowerCase()}</Term>.</>}</p>
          </details>
        </div>
      </div>
    </li>
  );
}

export function FindingsList({ sessions, before, onSee }: { sessions: SessionJson[]; before?: SessionCard[]; onSee: (round: string) => void }) {
  const all = findings(sessions, before), search = all.filter((f) => f.group === "search"), care = all.filter((f) => f.group === "care");
  return (
    <div className="@container flex flex-col gap-7">
      {search.length > 0 && <ul id="findings-list" className="m-0 grid list-none gap-x-12 p-0 @min-[900px]:grid-cols-2">{search.map((f) => <Row key={f.id} f={f} onSee={onSee} />)}</ul>}
      {care.length > 0 && (
        <div className="on-petal rounded-[24px] px-5 py-5 sm:px-7">
          <h3 className="m-0 flex items-center gap-2.5 font-sans text-[17px] font-semibold tracking-normal"><Info aria-hidden="true" className="size-5" />{search.length ? "Keep in mind while reading" : "So far"}</h3>
          <ul id="care-list" className="m-0 mt-3 grid list-none gap-x-12 gap-y-4 p-0 @min-[760px]:grid-cols-2">
            {care.map((f) => <li key={f.id} id={`finding-${f.id}`} className="text-[16px] leading-normal"><b className="font-semibold">{f.title}.</b> <span className="tabular-nums">{f.numbers}</span>{f.read && <> {f.read}</>}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

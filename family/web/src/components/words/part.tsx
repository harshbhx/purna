// One part of Purna's words: each line in English and in the other language, its sound if it has one, and a place to write
// it better.
import { Check, Pause, Pencil, Play } from "lucide-react";
import { memo, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Line, Part as Words } from "@/lib/every-word";
import type { Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import type { useReader } from "./reader";

const ROUND = "grid size-12 shrink-0 cursor-pointer place-items-center rounded-full outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring";

interface RowProps { x: Line; lang: Lang; mine?: string; saying: boolean; onHear: (x: Line) => void; onKeep: (x: Line, mine: string | null) => void }
/** Memoised: eight hundred of them stand on the page, and only the one that changes is drawn again. */
const Row = memo(function Row({ x, lang, mine, saying, onHear, onKeep }: RowProps) {
  const id = useId(), [words, setWords] = useState<string | null>(null), writing = words !== null;
  const close = () => { setWords(null); requestAnimationFrame(() => document.getElementById(`${id}b`)?.focus()); };
  const done = () => { const w = words!.trim(); onKeep(x, w && w !== x.own ? w : null); close(); };
  return (
    <li id={`line-${x.id.replace(/[. ]/g, "-")}`} className={cn("word-row", saying && "is-said", mine && "is-better")}>
      <p className="word-en">{x.en}</p>
      {x.aloud ? (
        <button type="button" onClick={() => onHear(x)} aria-label={saying ? "Stop" : "Hear this line"} aria-describedby={`${id}w`} className={cn(ROUND, "word-hear no-print", saying ? "bg-marigold text-[#2a1140]" : "bg-petal text-[#2a1140] hover:bg-marigold dark:text-white dark:hover:text-[#2a1140]")}>
          {saying ? <Pause aria-hidden="true" className="size-[19px] fill-current" /> : <Play aria-hidden="true" className="ml-0.5 size-[19px] fill-current" />}
        </button>
      ) : <span className="word-hear" />}
      <div className="word-own">
        {writing ? (
          <form onSubmit={(e) => { e.preventDefault(); done(); }} onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
            <label htmlFor={`${id}t`} className="sr-only">Your words for: {x.en}</label>
            <Textarea id={`${id}t`} lang={lang} autoFocus value={words} rows={Math.min(8, Math.max(2, Math.ceil(words.length / 34)))} maxLength={900} onChange={(e) => setWords(e.target.value)} onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)} className="text-[20px] leading-[1.5]" />
            <div className="mt-3 flex flex-wrap gap-2"><Button type="submit">Keep this one</Button><Button type="button" variant="ghost" onClick={close}>Leave it</Button></div>
          </form>
        ) : (
          <>
            <p id={`${id}w`} lang={lang} className="m-0">{mine ?? x.own}</p>
            {mine && <p className="m-0 mt-1.5 text-[17px] text-muted-foreground"><del lang={lang}>{x.own}</del> <button type="button" onClick={() => onKeep(x, null)} className="cursor-pointer font-semibold text-link underline underline-offset-4">Take mine away</button></p>}
          </>
        )}
      </div>
      {!writing && (
        <button id={`${id}b`} type="button" onClick={() => setWords(mine ?? x.own)} aria-label="Say it better" aria-describedby={`${id}w`} title="Say it better" className={cn(ROUND, "word-pen no-print", mine ? "bg-marigold text-[#2a1140]" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
          <Pencil aria-hidden="true" className="size-[19px]" />
        </button>
      )}
    </li>
  );
});

interface PartProps { p: Words; lang: Lang; name: string; better: Record<string, { mine: string }>; done: boolean; reader: ReturnType<typeof useReader>; onHear: (x: Line) => void; onKeep: RowProps["onKeep"]; onDone: (id: string) => void; /** Another part is open. On paper all of them are there. */ off: boolean; next?: { h: string; go: () => void } }
export function Part({ p, lang, name, better, done, reader, onHear, onKeep, onDone, off, next }: PartProps) {
  const aloud = p.lines.filter((x) => x.aloud), all = reader.now?.many && p.lines.some((x) => x.id === reader.now!.id);
  return (
    <section id={p.id} aria-labelledby={`${p.id}-h`} data-off={off || undefined} className={cn("word-part scroll-mt-28", p.id === "site" && "no-print")}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h2 id={`${p.id}-h`} tabIndex={-1} className="display m-0 text-[clamp(32px,3.6vw,48px)] text-balance outline-none">{p.h}</h2>
          <p className="m-0 mt-3 max-w-[44ch] text-[19px] leading-snug text-muted-foreground">{p.b}</p>
        </div>
        {aloud.length > 5 && (
          <Button type="button" variant="outline" className="no-print" onClick={() => (all ? reader.hush() : reader.say(aloud))}>
            {all ? <Pause aria-hidden="true" className="size-[18px] fill-current" /> : <Play aria-hidden="true" className="size-[18px] fill-current" />}{all ? "Stop" : `Hear all ${aloud.length}`}
          </Button>
        )}
      </div>
      <ul className="word-list" aria-label={`${p.h}, in English and ${name}`}>
        {p.lines.map((x) => <Row key={x.id} x={x} lang={lang} mine={better[x.id]?.mine} saying={reader.now?.id === x.id} onHear={onHear} onKeep={onKeep} />)}
      </ul>
      <div className="no-print mt-7 flex flex-wrap items-center justify-between gap-x-10 gap-y-5">
      <label className="inline-flex min-h-12 cursor-pointer items-center gap-3.5 text-[18px] font-semibold">
        <input type="checkbox" checked={done} onChange={() => onDone(p.id)} className="peer sr-only" />
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border-2 border-input text-transparent peer-checked:border-marigold peer-checked:bg-marigold peer-checked:text-[#2a1140] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"><Check strokeWidth={3} className="size-[18px]" /></span>
        I’ve gone through this part
      </label>
      {next && <Button type="button" size="lg" variant="outline" onClick={next.go}>Next: {next.h}</Button>}
      </div>
    </section>
  );
}

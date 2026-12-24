// /along: watching a round as it happens, on a phone in one hand next to them, or on a laptop in another town. The letters
// come from the page that plays (components/along/share.tsx) and stay behind the # of the address, so no server's log has them.
import { Pause, Play as PlayIcon, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { inWords, LivePicture } from "@/components/along/live";
import { Flower } from "@/components/brand/flower";
import { Logo } from "@/components/purna/logo";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { useAwake } from "@/hooks/use-awake";
import { mayFinish, roomOf, spaced } from "@/lib/along";
import { ALONG, type AlongText } from "@/lib/along-text";
import { NOTHING, searched, unlooked, Watching, wholeOnes, type LineIs, type Seen } from "@/lib/along-watch";
import { flowerFrom } from "@/lib/flower";
import { handOn } from "@/lib/hand-on";
import { STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import { PLAY } from "@/lib/play-text";
import { cn } from "@/lib/utils";

/** Where there's nothing more to come, whatever anybody does. */
const ENDS: readonly LineIs[] = ["unknown", "full", "often", "over"];
/** How long something that just happened stays under the picture (ms). */
const NEWS_MS = 5000;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const inAddress = () => roomOf(location.hash.slice(1).replace(/%20|\+/g, ""));

export function Along() {
  const { lang } = useSite(), t = ALONG[lang];
  const [room, setRoom] = useState<string | null>(null), [seen, setSeen] = useState<Seen>(NOTHING), line = useRef<Watching | null>(null);
  const watch = useCallback((letters: string | null) => {
    line.current?.close();
    line.current = null;
    setRoom(letters);
    setSeen(NOTHING);
    if (letters) { const l: Watching = (line.current = new Watching(letters, () => setSeen(l.seen))); }
  }, []);
  useEffect(() => {
    const go = () => watch(inAddress());
    go();
    addEventListener("hashchange", go);
    return () => { removeEventListener("hashchange", go); line.current?.close(); };
  }, [watch]);
  const over = ENDS.includes(seen.line);
  useAwake(!!room && !over);

  /** The letters somebody typed: into the address, so that the page can be opened again and the link sent on. */
  function typed(letters: string) { history.replaceState(history.state, "", `#${letters}`); watch(letters); }
  const again = () => { history.replaceState(history.state, "", location.pathname); watch(null); };
  // Letters that lead nowhere are typed again right there. What was really watched ends on its own picture.
  if (!room || (over && !seen.table)) return <Letters t={t} wrong={room && over ? t.is[seen.line as Exclude<LineIs, "live">] : ""} was={room ?? ""} onLetters={typed} />;
  return <Watched seen={seen} room={room} t={t} lang={lang} over={over} onAsk={(a) => line.current?.ask(a)} onAgain={again} />;
}

function Letters({ t, wrong, was, onLetters }: { t: AlongText; wrong: string; was: string; onLetters: (letters: string) => void }) {
  const [text, setText] = useState(was), [asked, setAsked] = useState(false), room = roomOf(text), field = useRef<HTMLInputElement>(null);
  // Whoever reads the letters out may leave some at one side without noticing. Six that can't be a room's are simply wrong.
  const says = !asked || room ? wrong : text.replace(/[^A-Z]/g, "").length < 6 ? t.short : t.is.unknown;
  useEffect(() => { if (wrong) field.current?.select(); }, [wrong]);
  const send = (e: FormEvent) => { e.preventDefault(); if (room) { onLetters(room); return; } setAsked(true); field.current?.focus(); };
  return (
    <SiteFrame plain>
      <section aria-labelledby="page-h" className="wrap grid items-center gap-x-16 gap-y-12 pt-10 pb-16 md:pt-[clamp(16px,4vh,56px)] md:pb-24 lg:grid-cols-[1fr_1.12fr] sideways:grid-cols-2 sideways:items-start sideways:gap-8 sideways:pt-3">
        {/* On a phone held sideways the words stand left, the letters right, and the picture stays away: all of it fits on the screen. */}
        <div className="sideways:contents">
          <div>
            <h1 id="page-h" className="display m-0 max-w-[13ch] text-[clamp(44px,min(5.4vw,10.5vh),78px)] text-balance sideways:text-[clamp(32px,5vw,44px)]">{t.enterH}</h1>
            <p className="m-0 mt-5 max-w-[40ch] text-[21px] leading-normal text-muted-foreground sideways:mt-3 sideways:text-[18px]">{t.enterB}</p>
            <p className="m-0 mt-2.5 max-w-[40ch] text-[18px] leading-normal text-muted-foreground sideways:text-[16px]">{t.beside}</p>
          </div>
          <form id="along-form" className="mt-8 flex max-w-[31rem] flex-col gap-4 md:mt-[clamp(14px,3.2vh,32px)] sideways:mt-0 sideways:gap-3" onSubmit={send}>
            <label htmlFor="along-room" className="text-[18px] font-semibold">{t.field}</label>
            <input
              id="along-room" ref={field} value={text} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={9} enterKeyHint="go" aria-invalid={!!says} aria-describedby={says ? "along-wrong" : undefined}
              className="display w-full rounded-3xl border-2 border-input bg-card px-6 py-4 text-[clamp(40px,11vw,64px)] sideways:py-3 sideways:text-[36px] leading-none tracking-[.1em] uppercase outline-none placeholder:text-muted-foreground/45 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring" placeholder="ABC DEF"
              onChange={(e) => { const v = e.target.value.toUpperCase(), r = roomOf(v); setText(v); setAsked(false); if (r && r !== was) onLetters(r); }}
            />
            {says && <p id="along-wrong" role="alert" className="m-0 text-[18px] leading-normal">{says}</p>}
            <Button type="submit" size="xl" className="mt-1 w-fit">{t.watch}</Button>
          </form>
        </div>
        {/* What they'll see, with what its light, its dark and its rings mean: a round leaves no time to read that. */}
        <figure className="panel on-night m-0 px-5 pt-5 pb-7 sideways:hidden md:px-8 md:pt-8 md:pb-9">
          <img src="/media/along/table.webp" width={1400} height={1091} alt="" className="h-auto w-full" />
          <figcaption><Key t={t} className="!mt-6 text-[17px] text-foreground" /></figcaption>
        </figure>
      </section>
    </SiteFrame>
  );
}

function Watched({ seen, room, t, lang, over, onAsk, onAgain }: { seen: Seen; room: string; t: AlongText; lang: Lang; over: boolean; onAsk: (a: "pause" | "go" | "finish") => void; onAgain: () => void }) {
  const p = PLAY[lang], [, tick] = useState(0), news = useNews(seen, t);
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(id); }, []);
  const { table, line, now } = seen, whole = wholeOnes(seen), shown = !!table && whole > 0 && now !== "ready" && now !== "learn", u = unlooked(seen.strips), searching = now === "round" || now === "paused", done = !searching || over;
  // At the end they look at their flower, and so does whoever watched.
  const came = outcome(seen, lang), flower = over || now === "flower" || now === "rest";
  const where = done ? came.words : u.left && u.right ? t.unlooked.both : u.left ? t.unlooked.left : u.right ? t.unlooked.right : t.unlooked.none;
  const state = line === "live" ? t.now[now] : t.is[line];
  // Pause and Carry on take each other's place, once the round has heard it. Whoever pressed one goes on from the other.
  const press = useRef<HTMLDivElement>(null), pressed = useRef(false), ask = (a: "pause" | "go" | "finish") => { pressed.current = true; onAsk(a); };
  useEffect(() => { if (pressed.current) handOn(press.current?.querySelector("button")); pressed.current = false; }, [now]);
  return (
    <div lang={lang} data-line={line} data-now={now} className="along on-night flex min-h-dvh flex-col">
      <header className="along-bar wrap flex h-[64px] shrink-0 items-center justify-between gap-4 md:h-[84px]">
        <a href="/" aria-label="Purna" className="rounded-xl no-underline"><Logo tone="night" className="h-[30px] md:h-[38px]" /></a>
        <p className="m-0 text-[17px] tracking-[.08em] text-night-muted tabular-nums">{spaced(room)}</p>
      </header>
      {!shown ? (
        <main id="main" className="grid flex-1 place-content-center justify-items-center gap-4 px-6 pb-[12vh] text-center">
          <h1 className="sr-only">{t.h}</h1>
          <p id="along-state" role="status" className="display m-0 max-w-[16ch] text-[clamp(38px,6vw,68px)] leading-[1.06] text-balance">{state}</p>
          {line === "live" && <><p className="m-0 max-w-[26ch] text-[20px] leading-normal text-night-muted">{t.readyB}</p><p id="along-beside" className="m-0 mt-5 max-w-[32ch] text-[18px] leading-normal text-balance text-night-muted sideways:mt-1 sideways:text-[16px]">{t.beside}</p></>}
          {over && <Button id="along-another" size="xl" variant="flame" className="mt-4" onClick={onAgain}>{t.another}</Button>}
        </main>
      ) : (
      <main id="main" className="along-live flex-1">
        <h1 className="sr-only">{t.h}</h1>
        <div className="along-table"><LivePicture seen={seen} t={t} done={done} /></div>
        <div className="along-words">
          {/* The clock stands outside what's read out by itself, or a screen reader would say it every second. */}
          <div className={cn("flex items-center gap-2.5 text-[18px] sideways:text-[16px]", line === "live" ? "text-night-muted" : "font-semibold text-marigold")}>
            {line === "lost" || line === "away" ? <WifiOff className="size-5 shrink-0" aria-hidden="true" /> : <span className={cn("along-dot", !(line === "live" && now === "round") && "still")} aria-hidden="true" />}
            <p id="along-state" className="m-0" role="status">{state}</p>
            {!done && <span id="along-clock" className="ml-auto tabular-nums">{clock(searched(seen, performance.now()))}</span>}
          </div>
          <p id="along-found" className="display m-0 mt-2 text-[clamp(44px,13vw,84px)] leading-[1.02] sideways:mt-1 sideways:text-[clamp(30px,5.2vw,40px)]">{t.found(seen.lit.size, whole)}</p>
          <p id="along-where" className="m-0 mt-3 text-[clamp(21px,5.4vw,28px)] leading-snug text-balance sideways:mt-1.5 sideways:text-[18px]">{where}</p>
          {!done && <p id="along-news" aria-live="polite" className="m-0 mt-2 min-h-[1.5em] text-[19px] text-marigold sideways:mt-1 sideways:text-[16px]">{news}</p>}
          {flower && <div id="along-flower" className="along-flower" aria-hidden="true"><Flower blooms petals={flowerFrom(...came.sides)} ground="night" className="aspect-square" /></div>}
          {table.check && !done && <p id="along-check" className="m-0 mt-2 max-w-[36ch] text-[17px] text-night-muted sideways:mt-1 sideways:text-[14px] sideways:leading-snug">{t.check}</p>}
          {done && !over && <p id="along-well" className="m-0 mt-4 max-w-[40ch] text-[18px] leading-normal text-night-muted sideways:mt-1.5 sideways:text-[14.5px] sideways:leading-snug">{t.well}</p>}
          {/* A round is only finished from its pause: a phone in the hand is pressed by accident, and pausing costs nobody anything.
              A check isn't finished from here at all. The room and the page that plays hold to both (mayFinish). */}
          <div ref={press} className="along-press">
            {over ? <Button id="along-another" size="xl" variant="flame" onClick={onAgain}>{t.another}</Button> : !searching || line !== "live" ? null : now === "paused" ? (
              <>
                <Button id="along-go" size="xl" variant="flame" onClick={() => ask("go")}><PlayIcon className="!size-5" />{p.on}</Button>
                {mayFinish(now, table.check) && <Button id="along-finish" size="xl" variant="night" onClick={() => ask("finish")}>{p.end}</Button>}
              </>
            ) : <Button id="along-pause" size="xl" variant="flame" onClick={() => ask("pause")}><Pause className="!size-5" />{p.pause}</Button>}
          </div>
          {!done && <Key t={t} />}
        </div>
      </main>
      )}
      <p className="sr-only" aria-live="polite">{shown ? inWords(seen, t) : ""}</p>
    </div>
  );
}

/** What the light on the picture means. */
const Key = ({ t, className }: { t: AlongText; className?: string }) => (
  <ul className={cn("along-key", className)}><li><i className="bg-[#b98a5e]" aria-hidden="true" />{t.bright}</li><li><i className="bg-[#1d0f29]" aria-hidden="true" />{t.dark}</li><li><i className="along-ring" aria-hidden="true" />{t.ring}</li></ul>
);

/** What it came to: found and whole on the left, then on the right, and that in the words the family's page has for it. */
function outcome(k: Seen, lang: Lang): { sides: [number, number, number, number]; words: string } {
  const sum = (side: "L" | "R", found: boolean) => k.items.filter((i) => i.kind === "whole" && i.side === side && (!found || k.lit.has(i.id))).length;
  const [l, lt, r, rt] = [sum("L", true), sum("L", false), sum("R", true), sum("R", false)];
  return { sides: [l, lt, r, rt], words: l + r === lt + rt ? STRINGS[lang].allFound : STRINGS[lang].found(l, lt, r, rt) };
}

/** The last thing that happened, for a few seconds: the bell, a light, or a broken one. */
function useNews(seen: Seen, t: AlongText): string {
  const [news, setNews] = useState(""), was = useRef({ hint: 0, broken: 0 }), { hint, broken } = seen;
  useEffect(() => {
    const h = hint?.n ?? 0, b = broken?.n ?? 0, w = was.current, rang = h > w.hint, touched = b > w.broken;
    was.current = { hint: h, broken: b };
    if (!rang && !touched) return;
    setNews(touched ? t.broken : hint!.by === "bell" ? t.bell(hint!.from) : hint!.from === "C" ? "" : t.light(hint!.from));
    const id = window.setTimeout(() => setNews(""), NEWS_MS);
    return () => window.clearTimeout(id);
  }, [hint, broken, t]);
  return news;
}

// /words: every line Purna says, in English and in one other language. Two people need it: somebody who speaks that language
// at home and hears what we can't, and an ethics committee, which has to read what a person in a study will read and hear.
import { Check, Printer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageHead } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { Part } from "@/components/words/part";
import { Pick } from "@/components/words/pick";
import { useReader } from "@/components/words/reader";
import "@/components/words/words.css";
import { asText, keep, readKept, type Kept } from "@/lib/better-words";
import { everyWord, type Line, type Part as Words } from "@/lib/every-word";
import { mailto } from "@/lib/facts";
import { fmtDate } from "@/lib/format";
import { browserLang, LANGS, type Lang } from "@/lib/lang";
import { loadText } from "@/lib/site-text";
import { learn } from "@/lib/words/learn";

const KEY = "in";
/** Who speaks a language at home and has gone through all of it, with the day. Nobody yet. */
const CHECKED: Partial<Record<Lang, { by: string; on: string }>> = {};
/** An address with a letter in it is only so long in some mail programs. */
const LONG = 1700;

/** To the top of the part that has just been opened. On a phone the row of parts slides along, so that its name is in view there. */
function jump(id: string) {
  const row = document.querySelector<HTMLElement>(".words-nav"), name = row?.querySelector<HTMLElement>("[aria-current]");
  if (row && name) row.scrollLeft = name.offsetLeft - row.offsetLeft - 20;
  document.getElementById(id)?.scrollIntoView?.({ block: "start", behavior: "instant" });
  document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
}

/** Which language to open: the one the address asks for, then the one Purna is read in here, then the browser's. */
function first(site: Lang): Lang {
  const asked = new URLSearchParams(location.search).get(KEY);
  return LANGS.find((l) => l.code === asked && asked !== "en")?.code ?? (site !== "en" ? site : (browserLang() ?? "es"));
}

export function EveryWord() {
  const { lang: site } = useSite(), [lang, setLang] = useState<Lang | null>(null), [parts, setParts] = useState<Words[] | null>(null), [failed, setFailed] = useState(false), [kept, setKept] = useState<Kept>({ better: {}, done: [] }), [copied, setCopied] = useState(false);
  const reader = useReader(lang ?? "en"), l = LANGS.find((x) => x.code === lang), many = Object.keys(kept.better).length;
  // The page is drawn ahead of time, before anybody knows which language they want.
  useEffect(() => { setLang((now) => now ?? first(site)); }, [site]);
  const get = useCallback(async (want: Lang) => {
    setFailed(false);
    const { lang: got, text } = await loadText(want, learn);
    if (got === want) { setParts(everyWord(want, text)); setKept(readKept(want)); } else setFailed(true);
  }, []);
  useEffect(() => { if (lang) { setParts(null); void get(lang); } }, [lang, get]);
  // A thousand lines are too many for one page: a part stands there at a time, the first one or the one in the address.
  const [at, setAt] = useState(0), jumps = useRef(false), there = parts !== null;
  useEffect(() => { const i = parts?.findIndex((p) => `#${p.id}` === location.hash) ?? -1; if (i >= 0) { jumps.current = true; setAt(i); } }, [there]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (i: number) => { reader.hush(); jumps.current = true; setAt(i); history.replaceState(history.state, "", `#${parts![i].id}`); };
  useEffect(() => { if (there && jumps.current) { jumps.current = false; jump(parts![at].id); } }, [there, at]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (to: Lang) => { reader.hush(); setLang(to); history.replaceState(history.state, "", `?${KEY}=${to}${location.hash}`); };
  const { now, say, hush } = reader;
  const onHear = useCallback((x: Line) => (now?.id === x.id ? hush() : say([x])), [now, say, hush]);
  const onKeep = useCallback((x: Line, mine: string | null) => setKept((k) => {
    const better = { ...k.better };
    if (mine) better[x.id] = { now: x.own, mine }; else delete better[x.id];
    const next = { ...k, better };
    keep(lang!, next);
    return next;
  }), [lang]);
  const onDone = useCallback((id: string) => setKept((k) => { const next = { ...k, done: k.done.includes(id) ? k.done.filter((x) => x !== id) : [...k.done, id] }; keep(lang!, next); return next; }), [lang]);
  const text = useMemo(() => (l && parts && (many || kept.done.length) ? asText(l.code, kept, parts) : ""), [l, parts, kept, many]);
  async function copy() {
    try { await navigator.clipboard.writeText(text); } catch { window.prompt("Copy this:", text); return; }
    setCopied(true); setTimeout(() => setCopied(false), 2200);
  }
  const total = parts?.reduce((n, p) => n + p.lines.length, 0) ?? 0, aloud = parts?.reduce((n, p) => n + p.lines.filter((x) => x.aloud).length, 0) ?? 0;
  const letter = text.length < LONG ? text : "I’ve copied my lines on the page. I’ll paste them here:\n\n";

  return (
    <SiteFrame english plain>
      <div className="words-paper">
        <div className="no-print">
          <PageHead h="Every word, side by side" lede="What Purna says to the person, to their family and to whoever sits beside them, in English and in one more language. Pick yours." picture={<Pick value={lang} onPick={pick} />} />
          <div className="wrap grid gap-x-16 gap-y-9 text-[19px] leading-[1.5] md:grid-cols-2">
            <div><h2 className="display m-0 text-[28px]">You speak it at home</h2><p className="m-0 mt-3 max-w-[46ch] text-muted-foreground">Listen to a line, or read it the way you’d say it to your own father. If it sounds wrong, press the pencil and write it better. We made these words ourselves, and your ear is worth more than ours.</p></div>
            <div><h2 className="display m-0 text-[28px]">You sit on an ethics committee</h2><p className="m-0 mt-3 max-w-[46ch] text-muted-foreground">This is all a person in a study would read or hear in the app, next to its English. The names and numbers are examples. Print it, or save it as a PDF.</p></div>
          </div>
          <div className="wrap mt-14 md:mt-20">
            <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-10 gap-y-4 border-t-2 border-border pt-7 text-[18px]" aria-live="polite">
              {failed ? <p className="m-0">We couldn’t get these words. Check your connection, and <button type="button" onClick={() => void get(lang!)} className="cursor-pointer font-semibold text-link underline underline-offset-4">try again</button>.</p>
                : <p className="m-0 max-w-[62ch] text-muted-foreground">{l && parts ? <>{total} lines, {aloud} of them said aloud. {CHECKED[l.code] ? `Gone through by ${CHECKED[l.code]!.by}, who speaks it at home, on ${fmtDate(CHECKED[l.code]!.on, { day: "numeric", month: "long", year: "numeric" })}.` : `Nobody who speaks ${l.english} at home has gone through them yet.`}</> : "Getting the words…"}</p>}
              {parts && <Button type="button" variant="outline" onClick={() => window.print()}><Printer aria-hidden="true" className="size-[18px]" /> Print it</Button>}
            </div>
          </div>
        </div>
        {l && parts && (
          <div className="wrap words-page">
            <div className="words-print"><h1 className="display">Every word in Purna, in English and <span lang={l.code}>{l.name}</span></h1><p className="m-0">Printed on {fmtDate(new Date().toISOString(), { day: "numeric", month: "long", year: "numeric" })} from purna.byharsh.cv/words. All a person in a study would read or hear in the app. The names and numbers are examples. The website’s own pages aren’t in this print.{!CHECKED[l.code] && ` The ${l.english} is our own draft: nobody who speaks it at home has gone through it yet.`}</p></div>
            <nav aria-label="Parts" className="words-nav no-print">
              {parts.map((p, i) => <a key={p.id} href={`#${p.id}`} aria-current={i === at || undefined} onClick={(e) => { e.preventDefault(); go(i); }}>{p.h}{kept.done.includes(p.id) ? <Check aria-label="gone through" strokeWidth={3} /> : <span>{p.lines.length}</span>}</a>)}
            </nav>
            <div>{parts.map((p, i) => <Part key={`${l.code} ${p.id}`} p={p} lang={l.code} name={l.english} better={kept.better} done={kept.done.includes(p.id)} reader={reader} onHear={onHear} onKeep={onKeep} onDone={onDone} off={i !== at} next={parts[i + 1] && { h: parts[i + 1].h, go: () => go(i + 1) }} />)}</div>
          </div>
        )}
      </div>
      {text && (
        <div id="words-send" className="no-print on-night sticky bottom-0 z-40 bg-background pb-[env(safe-area-inset-bottom)] text-foreground">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-4">
            <p role="status" className="m-0 text-[18px] leading-snug"><b>{many === 0 ? "No line to change so far." : many === 1 ? "1 better line." : `${many} better lines.`}</b> {copied ? "Copied." : many === 1 ? "It stays on this device until you send it." : "All of it stays on this device until you send it."}</p>
            <div className="flex flex-wrap gap-2.5"><Button type="button" variant="flame" onClick={() => void copy()}>{copied ? "Copied" : many > 1 ? "Copy them" : "Copy it"}</Button><Button asChild variant="night"><a href={`${mailto(`Purna in ${l!.english}: better words`)}&body=${encodeURIComponent(letter)}`} onClick={() => { if (letter !== text) void copy(); }}>Send by email</a></Button></div>
          </div>
        </div>
      )}
    </SiteFrame>
  );
}

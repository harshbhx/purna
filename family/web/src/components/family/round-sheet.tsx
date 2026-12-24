// One round, opened: the whole screen on a phone or a tablet, a wide sheet on a desktop. The flower and the sentence come first, then the
// search played back on its table, four plain facts, and every number for the therapist folded away.
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronDown, ChevronLeft, ChevronRight, Play, Send, Trash2, X } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { RoundFlower } from "@/components/brand/round-flower";
import { SearchOnTable } from "@/components/purna/table/search-on-table";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { api, ApiError } from "@/lib/api";
import { flowerFrom, flowerOf } from "@/lib/flower";
import { fmtDate, fmtWhen } from "@/lib/format";
import { foundWords, roundLines, useLang, useT } from "@/lib/i18n";
import { dizzyHelp, PLAY } from "@/lib/play-text";
import { forgetPlayed, therapistRows } from "@/lib/session";
import { shareFlower } from "@/lib/share-flower";
import type { SessionCard, SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "./app";

/** Gets a round in full, once. `gone`: it was on the page when the page was drawn, and somebody has deleted it since. */
export function useRound(id: string | null): { session: SessionJson | null; failed: boolean; gone: boolean; again: () => void } {
  const { full, familyKey, demo } = useApp();
  const [, turn] = useState(0), [failed, setFailed] = useState<string | null>(null), [gone, setGone] = useState<string | null>(null), have = id ? full.get(id) ?? null : null;
  useEffect(() => {
    if (!id || have || demo || !familyKey || failed === id || gone === id) return;
    let mine = true;
    api<{ session: SessionJson }>(`/me/sessions/${id}`, { auth: familyKey }).then(
      (r) => { full.set(id, r.session); if (mine) turn((n) => n + 1); },
      (e) => { if (mine) (e instanceof ApiError && e.status === 404 ? setGone : setFailed)(id); },
    );
    return () => { mine = false; };
  }, [id, have, demo, familyKey, failed, gone, full]);
  return { session: have, failed: !!id && failed === id, gone: !!id && gone === id, again: () => setFailed(null) };
}

/** Takes one round off the page: somebody else only tried it, or the family doesn't want it there. Quiet, at the foot, and asked
 *  about once more, because it goes for everyone and doesn't come back. */
function DeleteRound({ id, onGone }: { id: string; onGone: () => void }) {
  const t = useT(), r = t.round, { familyKey, full } = useApp(), [is, setIs] = useState<"" | "asked" | "going" | "failed">(""), was = useRef(is);
  useEffect(() => { if (!is !== !was.current) document.getElementById(is ? "drop-b" : "drop-ask")?.focus(); was.current = is; }, [is]);
  async function go() {
    setIs("going");
    try { await api(`/me/sessions/${id}`, { method: "DELETE", auth: familyKey }); } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) { setIs("failed"); return; }              // 404: somebody else was quicker
    }
    full.delete(id);
    forgetPlayed([id]);
    onGone();
  }
  if (!is) return <Button id="drop-ask" size="lg" variant="ghost" className="-ml-3 self-start text-muted-foreground" onClick={() => setIs("asked")}><Trash2 />{r.drop}</Button>;
  return (
    <div role="group" aria-label={r.drop} className="flex flex-col items-start gap-4 rounded-[22px] bg-surface p-5">
      <p id="drop-b" tabIndex={-1} className="m-0 text-[18px] leading-normal outline-none">{r.dropB}</p>
      <div className="flex flex-wrap gap-3">
        <Button id="drop-go" size="lg" variant="destructive" disabled={is === "going"} onClick={() => void go()}><Trash2 />{r.drop}</Button>
        <Button size="lg" variant="outline" disabled={is === "going"} onClick={() => setIs("")}>{t.cancel}</Button>
      </div>
      {is === "failed" && <p role="alert" className="m-0 text-[17px] font-semibold text-danger">{r.dropNo}</p>}
    </div>
  );
}

export function RoundSheet({ c, earlier, later, onGo, onClose, onClosed, onGone }: { c: SessionCard; earlier?: string; later?: string; onGo: (id: string) => void; onClose: () => void; /** The sheet has gone: give the focus back. `gone`: the round had been deleted somewhere else, so the list is out of date. */ onClosed: (gone: boolean) => void; /** It was deleted here. */ onGone: () => void }) {
  const t = useT(), lang = useLang(), r = t.round, { me, demo } = useApp(), calm = useReducedMotion();
  const { session, failed, gone, again } = useRound(c.id), [plays, setPlays] = useState(0), [saved, setSaved] = useState(false);
  useEffect(() => { setPlays(0); setSaved(false); document.getElementById("round-scroll")?.scrollTo?.({ top: 0 }); }, [c.id]);
  // Until the search itself is here, its petals are only outlines: which ones were found isn't known yet.
  const petals = useMemo(() => (session ? flowerOf(session) : flowerFrom(0, c.leftTotal, 0, c.rightTotal)), [session, c]);
  const sentence = foundWords(c, lang), day = fmtDate(c.startedAt, { weekday: "long", day: "numeric", month: "long" }, lang);
  const send = async () => { setSaved((await shareFlower(petals, sentence, day, r.notTest, r.line(me.patient.name)).catch(() => "closed")) === "saved"); };
  const turnTo = "size-12 rounded-full border-2 border-white/35 text-white hover:border-white hover:bg-white/10 disabled:opacity-30";
  return (
    <DialogPrimitive.Root open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgb(23_10_38/0.62)] backdrop-blur-[4px] data-[state=open]:animate-[fade-in_160ms_ease-out]" />
        <DialogPrimitive.Content lang={lang} aria-describedby="detail-summary" onCloseAutoFocus={(e) => { e.preventDefault(); onClosed(gone); }}
          className="fixed inset-0 z-50 bg-card text-foreground outline-none data-[state=open]:animate-[fade-in_200ms_ease-out] lg:inset-auto lg:top-1/2 lg:left-1/2 lg:h-[min(860px,calc(100dvh-40px))] lg:w-[min(1120px,calc(100vw-48px))] lg:-translate-x-1/2 lg:-translate-y-1/2 lg:overflow-hidden lg:rounded-[36px] lg:shadow-[0_40px_90px_-30px_rgb(23_10_38/0.55)]">
          <div id="round-scroll" tabIndex={-1} className="h-full overflow-y-auto overscroll-contain outline-none lg:grid lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1fr)] lg:overflow-hidden">
            <header className="on-night flex flex-col px-5 pt-4 pb-9 max-lg:rounded-b-[32px] lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:pt-6 lg:pb-8">
              <div className="flex items-center gap-2 max-lg:pr-14">
                <button type="button" disabled={!earlier} onClick={() => earlier && onGo(earlier)} aria-label={r.earlier} className={`${turnTo} grid cursor-pointer place-items-center outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-default`}><ChevronLeft aria-hidden="true" /></button>
                <button type="button" disabled={!later} onClick={() => later && onGo(later)} aria-label={r.later} className={`${turnTo} grid cursor-pointer place-items-center outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:cursor-default`}><ChevronRight aria-hidden="true" /></button>
                <DialogPrimitive.Title id="detail-title" className="m-0 ml-2 font-sans text-[18px] leading-tight font-semibold tracking-normal text-night-muted">{fmtWhen(c.startedAt, lang)}</DialogPrimitive.Title>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-7 pt-8 lg:gap-9 lg:pt-4">
                <RoundFlower key={c.id + (session ? "" : "-soon")} petals={petals} left={[c.leftHits, c.leftTotal]} right={[c.rightHits, c.rightTotal]} words={{ left: t.left, right: t.right, of: t.ofN }} label={sentence} blooms={!!session && !calm} className="mx-auto w-full max-w-[min(430px,44dvh)] max-lg:max-w-[min(300px,42dvh)] [&_.display]:text-[32px]" />
                <div className="flex flex-col items-start gap-5">
                  <DialogPrimitive.Description id="detail-summary" className="display m-0 text-[clamp(28px,2.7vw,37px)] leading-[1.08] text-balance text-white">{sentence}</DialogPrimitive.Description>
                  <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-3">
                    <Button id="send-flower" size="lg" disabled={!session} onClick={() => void send()}><Send />{r.send}</Button>
                    <span className="text-[17px] text-night-muted">{saved ? <span role="status">{r.sent}</span> : c.comfort ? t.felt(c.comfort) : null}</span>
                  </div>
                  {c.comfort === "dizzy" && <p className="m-0 rounded-2xl bg-danger-bg px-4 py-3 text-[17px] leading-snug text-danger">{dizzyHelp(PLAY[lang])} {t.dizzy}</p>}
                </div>
              </div>
            </header>
            <div className="flex flex-col gap-9 px-5 pt-8 pb-12 lg:min-h-0 lg:overflow-y-auto lg:px-9 lg:pt-8 lg:pb-10">
              <section aria-labelledby="search-h">
                <h2 id="search-h" className="display m-0 pr-14 text-[27px]">{r.searchH}</h2>
                <p className="m-0 mt-1.5 max-w-[46ch] text-[17px] leading-normal text-muted-foreground lg:pr-10">{r.legend}</p>
                <div id="detail-replay" className="mt-5">
                  {session ? <SearchOnTable key={c.id} session={session} playKey={plays} className="rounded-[22px]" />
                    : <div className="grid aspect-[41/29] w-full place-items-center rounded-[22px] bg-night px-6 text-center text-[18px] text-white">
                        {gone ? <span role="alert">{r.gone}</span> : failed ? <span className="flex flex-col items-center gap-4"><span role="alert">{r.failed}</span><Button variant="night" size="lg" onClick={again}>{t.away.again}</Button></span> : r.getting}
                      </div>}
                </div>
                {session && <Button size="lg" variant="outline" className="mt-4" onClick={() => setPlays((n) => n + 1)}><Play />{r.again}</Button>}
              </section>
              {session && (
                <>
                  <section aria-labelledby="went-h">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                      <h2 id="went-h" className="display m-0 text-[27px]">{r.wentH}</h2>
                      <a href="/docs/measures" className="inline-flex min-h-12 items-center text-[17px]">{r.what}</a>
                    </div>
                    <dl className="m-0 mt-2">
                      {roundLines(session, lang).map((m) => (
                        <div key={m.label} className="measure grid gap-x-6 gap-y-0.5 border-t-2 border-border py-3.5 text-[18px] leading-snug sm:grid-cols-[1fr_1.35fr]"><dt className="text-[17px] text-muted-foreground">{m.label}</dt><dd className="m-0 font-semibold">{m.value}</dd></div>
                      ))}
                    </dl>
                  </section>
                  <Collapsible className="rounded-[22px] bg-surface">
                    <CollapsibleTrigger className="group flex min-h-[62px] w-full cursor-pointer items-center justify-between gap-4 rounded-[22px] px-5 text-left text-[18px] font-semibold outline-none focus-visible:outline-3 focus-visible:outline-ring">
                      {r.details}<ChevronDown className="size-6 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <dl lang="en" className="m-0 grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-5 gap-y-2.5 px-5 pb-6 text-[17px] leading-snug [overflow-wrap:anywhere]">
                        {therapistRows(session).map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="m-0 tabular-nums">{v}</dd></Fragment>)}
                      </dl>
                    </CollapsibleContent>
                  </Collapsible>
                </>
              )}
              <p className="m-0 text-[17px] text-muted-foreground">{t.notDiagnosis}</p>
              {!demo && !gone && <DeleteRound key={c.id} id={c.id} onGone={onGone} />}
            </div>
          </div>
          <DialogPrimitive.Close aria-label={t.close} className="absolute top-4 right-4 grid size-12 cursor-pointer place-items-center rounded-full bg-night-line text-white outline-none hover:bg-night-raised focus-visible:outline-3 focus-visible:outline-ring lg:top-5 lg:right-6 lg:bg-muted lg:text-foreground lg:hover:bg-dusk-deep dark:lg:hover:bg-night-raised"><X aria-hidden="true" className="size-6" /></DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

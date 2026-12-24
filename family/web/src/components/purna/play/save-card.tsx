// Save, for a round played in a browser. Nothing is sent until the button is pressed. With a family page on this device
// the round goes there; without one, the page is made from a name alone, the same way a headset's code makes one. Without
// the internet it waits on this device, and goes out by itself later (lib/unsent). With "Only on this device" switched on,
// the page is made here and nothing is ever sent (lib/on-device).
//
// It's the one bright thing on the page after a round, so it takes as little of it as it can: `folded`, it's a single button until
// somebody wants to keep the flower, and once it's kept it's one quiet line, because by then the next thing to do is another one.
import { Check, Clock } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Anew } from "@/components/site/anew";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, getKey, keepsKey, onDevice, setKey } from "@/lib/api";
import { forgetHere } from "@/lib/here";
import { inSafari } from "@/lib/home-app";
import { wayIn } from "@/lib/invite";
import { HERE, ownName } from "@/lib/own";
import type { PlayText } from "@/lib/play-text";
import { pageHere, type Goes } from "@/lib/in-a-row";
import { forgetPlayed, markSaved } from "@/lib/session";
import type { Me, SessionJson } from "@/lib/types";
import { addRound as addTo, isAway, isShut, keepUnsent, letGo, makePage, pageToBe, sendUnsent, useUnsent, whereIs } from "@/lib/unsent";
import { cn } from "@/lib/utils";

/** A switch on the yellow card. */
const SWITCH = "switch [--flame:#2a1140] checked:before:!bg-white";

/** Where a round is by now, in one line: on their page, with the way there, or `waits` on this device for the internet. `then`: where the
 *  next ones go, if there are any. */
export function OnPage({ says, waits = false, open, then }: { says: string; waits?: boolean; open: string; then?: string }) {
  const Icon = waits ? Clock : Check;
  return (
    <div id="save" className="flex w-full flex-wrap items-center gap-x-5">
      <p id={waits ? "save-kept" : "save-done"} role="status" tabIndex={-1} className="m-0 flex min-h-12 max-w-full items-center gap-2.5 text-[19px] leading-snug font-semibold outline-none [overflow-wrap:anywhere]"><Icon className="size-6 shrink-0 text-marigold" aria-hidden="true" strokeWidth={2.6} />{says}</p>
      {!waits && <a href={wayIn()} className="inline-flex min-h-12 items-center text-[18px] font-semibold">{open}</a>}
      {then && <p id="save-next" className="m-0 basis-full text-[17px] leading-snug text-night-muted">{then}</p>}
    </div>
  );
}

/** `known`: the name on the family page this device has, when it's already been asked for. `also`: the rounds before this one
 *  that aren't saved yet; they go with it, unless the switch that `alsoSays` stands by is off. `onTried`: it wasn't a round of
 *  the person whose page it is. A daughter tries it on her father's phone, and his page and his therapist would take it for his.
 *  `when`: when it was played, for a round that isn't the one just over. `onSaved`: they're on a page, or wait here to go there, and
 *  which page that is. `goesOn`: a sitting can follow, and its rounds go there too (lib/in-a-row). `folded`: one button, where there's
 *  no page yet, and what it asks comes when that's pressed. */
export function SaveCard({ session, t, h = t.saveH, when, known, also = [], alsoSays, onTried, onSaved, goesOn = false, folded = false }: { session: SessionJson; t: PlayText; h?: string; when?: string; known?: string; also?: SessionJson[]; alsoSays?: string; onTried?: () => void; onSaved?: (to: Goes) => void; goesOn?: boolean; folded?: boolean }) {
  // "asking": there's a page on this device and its name is on the way. "away": it couldn't be reached just now.
  // "shut": the server doesn't know this device's key. That can be its own mistake, so a new page takes the place of that one only
  // when somebody says so. `at`: what opened the page this card speaks of.
  const [page, setPage] = useState(() => goes(known)), at = useRef(pageHere()), went = useRef<Goes | null>(null);
  const [typed, setTyped] = useState(""), [only, setOnly] = useState(false);
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState<"no" | "room" | "part" | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [kept, setKept] = useState<string | null>(null), waiting = useUnsent();   // waiting on this device for the internet
  const coming = page.is === "none" ? pageToBe() : null;                          // a page that's made once there's internet again
  const [earlier, setEarlier] = useState(true), [tried, setTried] = useState(false), made = useRef(false);   // made: this card made the page, so it knows whose round it is
  const all = earlier ? [session, ...also] : [session], asks = page.is === "known" && !made.current && !failed && !tried;
  const stays = only || getKey() === HERE || (page.is === "known" && !getKey());  // nothing is sent then

  async function look(): Promise<string | null> {
    try {
      const me = await api<Me>("/me", { auth: getKey() });
      setPage({ is: "known", name: me.patient.name });
      return me.patient.name;
    } catch (e) {
      const shut = e instanceof ApiError && e.status === 401;
      setPage({ is: shut ? "shut" : "away", name: "" });
      if (shut) return null;
      throw e;
    }
  }
  useEffect(() => { if (page.is === "asking") void look().catch(() => {}); /* offline: pressing Save tries again */ }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The rounds went out while this was still on the screen. Or their page doesn't open any more, and they'd wait here for good: that's said
  // now, while whoever played is still here and they can go on another one.
  const gone = kept !== null && isShut(session.sessionId);
  useEffect(() => {
    if (kept === null || (!gone && whereIs(session.sessionId) === "here")) return;
    setKept(null);
    if (gone) { markSaved(all.map((s) => s.sessionId), false); setPage({ is: "shut", name: "" }); return; }
    if (whereIs(session.sessionId) === "refused") { markSaved(all.map((s) => s.sessionId), false); setFailed("no"); return; }
    if (went.current && !went.current.key) { went.current = { ...went.current, key: pageHere() }; onSaved?.(went.current); }   // their page has been made meanwhile
    if (kept) setSaved(kept);
    else void look().then((n) => setSaved(n ?? ""), () => setSaved(""));
  }, [kept, waiting, gone]); // eslint-disable-line react-hooks/exhaustive-deps

  /** They're on a page, or on their way there. The ones left out were somebody else's. */
  function settled() {
    markSaved(all.map((s) => s.sessionId));
    if (!earlier) forgetPlayed(also.map((s) => s.sessionId));
  }
  const safe = saved !== null || kept !== null;
  // The button that was pressed is gone by then, so the line that says it's kept takes the focus, and is read out.
  useEffect(() => {
    if (!safe) return;
    if (document.activeElement === document.body) document.getElementById(kept === null ? "save-done" : "save-kept")?.focus({ preventScroll: true });
    if (went.current) onSaved?.(went.current);
  }, [safe]); // eslint-disable-line react-hooks/exhaustive-deps
  function leaveOut() {
    forgetPlayed([session.sessionId]);
    setTried(true);
    onTried?.();
  }
  useEffect(() => { if (tried) document.getElementById("save-out")?.focus({ preventScroll: true }); }, [tried]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(null);
    // Another page was opened on this device since, in another tab: say whose it is before a round goes there.
    const now = pageHere();
    if (now !== at.current) {
      const next = goes();
      at.current = now;
      made.current = false;
      setPage(next);
      if (next.is === "asking") await look().catch(() => {});
      setBusy(false);
      return;
    }
    if (page.is === "known" && now === HERE) setKey(HERE);        // a page of its own that isn't the one open now
    let name = page.is === "none" ? coming ?? typed.trim() : page.name, to = getKey();
    // To the page this card speaks of, whatever is opened in another tab while they're on their way.
    const addRound = (s: SessionJson) => addTo(s, to);
    // Closed in front of "Saving…": nobody knows what has arrived, so they wait here and go out again. Twice does no harm.
    const leaving = () => { if (!only && to !== HERE && (page.is !== "none" || !now)) keepUnsent(all, name, to); };
    window.addEventListener("pagehide", leaving);
    try {
      if (coming) { await sendUnsent(); to = getKey(); }           // the page this one belongs on comes first
      if (page.is === "none" && !(coming && to)) {
        if (coming) throw new ApiError(0, "offline", "");
        ({ key: to, name } = only ? { key: HERE, name: (await onDevice()).startOwn(name) } : await makePage(session, name));
        made.current = true;
        setPage({ is: "known", name });           // if a round before it fails now, trying again must not make a second page
        if (now && getKey() === to) forgetHere(); // it took the place of the one that didn't open
        if (only) await addRound(session);
      } else {
        const found = page.is === "known" || coming ? name : await look();
        if (found === null) return;               // it says so
        name = found;
        await addRound(session);
      }
      for (const s of all.slice(1)) await addRound(s);
      letGo(all);                                // it wasn't closed after all, only put aside; or they waited for a page that's gone
      settled();
      went.current = { key: to, name };
      setSaved(name);
    } catch (e) {
      if (page.is !== "none" && e instanceof ApiError && e.status === 401) setPage({ is: "shut", name: "" });
      // What waits here is tied to the key that's here, so it can't wait for a new page while there's an old one.
      else if (!only && isAway(e) && (page.is !== "none" || !now) && keepUnsent(all, name, to)) { settled(); went.current = { key: to, name }; setKept(name); }
      // A page on this device needs nothing but its own code. When that didn't come, only the page opened anew asks for it again.
      else setFailed(e instanceof ApiError && e.code === "no_room" ? "room" : (only || to === HERE) && isAway(e) ? "part" : "no");
    } finally { window.removeEventListener("pagehide", leaving); at.current = pageHere(); setBusy(false); }
  }

  const [asked, ask] = useState(!folded);
  useEffect(() => { if (folded && asked) { document.getElementById("save-h")?.focus({ preventScroll: true }); document.getElementById("save")?.scrollIntoView?.({ block: "nearest" }); } }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps
  // What Save does is said before anything is typed, and long before anything is sent. (The privacy page opens beside this one: the round
  // is only in this tab until it's saved.)
  const fresh = page.is === "none" && !coming, notice = !stays && <p id="save-goes" className="m-0 text-[16px] leading-snug">{t.goes} <a href="/docs/privacy" target="_blank" rel="noopener" className="font-semibold text-inherit underline underline-offset-3">{t.goesMore}</a></p>;
  const then = goesOn && keepsKey() && went.current?.key === pageHere() ? t.goAlong : undefined;      // where the browser keeps no key, each round is asked about
  if (saved !== null) return <OnPage says={t.saved(saved)} open={t.open} then={then} />;
  if (kept !== null) return <OnPage says={t.kept(kept)} waits open={t.open} then={then} />;
  if (fresh && !asked) return <div id="save" className="w-full"><Button id="save-open" size="xl" variant="flame" className="max-sm:w-full" onClick={() => ask(true)}>{h}</Button></div>;
  return (
    <section id="save" aria-labelledby="save-h" className={cn("flex w-full scroll-my-5 flex-col gap-3.5 rounded-3xl p-6 sm:p-7", tried ? "bg-night-raised" : "on-marigold")}>
      <div>
        {/* It was somebody else's try, so the line under it is all there is to say. */}
        <h2 id="save-h" tabIndex={-1} className={cn("display m-0 text-[28px] leading-tight outline-none", tried && "sr-only")}>{h}</h2>
        {when && <p id="save-when" className="m-0 mt-1.5 text-[18px] tabular-nums">{when}</p>}
      </div>
      <form onSubmit={save} className="flex flex-col gap-3.5">
        {fresh && (
          <>
            <div aria-live="polite"><p key={String(only)} className="m-0 animate-[fade-in_260ms_ease-out] text-[18px] leading-normal">{only ? `${t.onlyB}${inSafari() ? ` ${t.onlySafari}` : ""}` : t.saveB}</p></div>
            {notice}
            <div className="flex flex-col gap-2">
              <Label htmlFor="save-name">{t.saveName}</Label>
              {/* An example inside the field looks as if somebody had filled it in already. */}
              <p id="save-name-ex" className="m-0 text-[17px]">{t.saveNameEx}</p>
              <Input id="save-name" name="nickname" value={typed} onChange={(e) => setTyped(e.target.value)} aria-describedby="save-name-ex" maxLength={40} required pattern=".*\S.*" autoComplete="off" className="scroll-mb-24 border-transparent" />
            </div>
          </>
        )}
        {asks && <p id="save-whose" className="m-0 text-[18px] leading-normal">{t.whose(page.name)}</p>}
        {tried && <p id="save-out" role="status" tabIndex={-1} className="m-0 text-[18px] leading-normal outline-none">{t.leftOut(page.name)}</p>}
        {also.length > 0 && alsoSays && <label id="save-also" className="-my-1 flex min-h-12 w-fit cursor-pointer items-center gap-3.5 text-[18px] font-semibold"><input type="checkbox" role="switch" checked={earlier} onChange={(e) => setEarlier(e.target.checked)} className={SWITCH} />{alsoSays}</label>}
        {page.is === "shut" && <p id="save-shut" role="status" className="m-0 text-[18px] leading-normal">{t.shut}</p>}
        {!fresh && notice}
        {/* Right under the name, so that it's still in view above a phone's keyboard. */}
        <div className="flex flex-wrap gap-3">
          {failed === "part" ? <Anew size="lg" autoFocus /> : (
            <Button id="save-go" type="submit" size="lg" className="max-sm:w-full [overflow-wrap:anywhere]" variant={tried ? "outline" : "default"} disabled={busy || page.is === "asking"}>
              {busy ? t.saving : coming ? t.saveTo(coming) : page.is === "known" ? t.saveTo(page.name) : page.is === "none" ? t.keep : page.is === "shut" ? t.retry : h}
            </Button>
          )}
          {asks && <Button id="save-not" type="button" size="lg" className="max-sm:w-full" variant="outline" disabled={busy} onClick={leaveOut}>{t.trying}</Button>}
          {page.is === "shut" && <Button id="save-new" type="button" size="lg" variant="outline" className="border-[#2a1140]/60 hover:border-[#2a1140]" disabled={busy} onClick={() => setPage({ is: "none", name: "" })}>{t.save}</Button>}
        </div>
        {fresh && <label className="-my-1 flex min-h-12 w-fit cursor-pointer items-center gap-3.5 text-[18px] font-semibold"><input id="save-only" type="checkbox" role="switch" checked={only} onChange={(e) => { setOnly(e.target.checked); setFailed(null); }} className={SWITCH} />{t.only}</label>}
        {failed && <p role="alert" className="m-0 text-[17px] font-semibold">{failed === "room" ? t.onlyNo : t.saveFail}</p>}
      </form>
    </section>
  );
}

/** Where a round goes, as far as that's known without asking. */
function goes(known?: string): { is: "none" | "asking" | "known" | "away" | "shut"; name: string } {
  const k = pageHere(), name = known ?? (k === HERE ? ownName() : null);
  return !k ? { is: "none", name: "" } : name ? { is: "known", name } : { is: "asking", name: "" };
}

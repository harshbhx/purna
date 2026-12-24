// Save, for a round played in a browser. Nothing is sent until the button is pressed. With a family page on this device
// the round goes there; without one, the page is made from a name alone, the same way a headset's code makes one. Without
// the internet it waits on this device, and goes out by itself later (lib/unsent). With "Only on this device" switched on,
// the page is made here and nothing is ever sent (lib/on-device).
import { Check, Clock } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, getKey, onDevice, setKey } from "@/lib/api";
import { HERE, ownName } from "@/lib/own";
import type { PlayText } from "@/lib/play-text";
import { forgetPlayed, markSaved } from "@/lib/session";
import type { Me, SessionJson } from "@/lib/types";
import { addRound, isAway, keepUnsent, makePage, pageToBe, sendUnsent, useUnsent, whereIs } from "@/lib/unsent";

/** A switch on the yellow card. */
const SWITCH = "switch [--flame:#2a1140] checked:before:!bg-white";

/** `known`: the name on the family page this device has, when it's already been asked for. `also`: the rounds before this one
 *  that aren't saved yet; they go with it, unless the switch that `alsoSays` stands by is off. `onTried`: it wasn't a round of
 *  the person whose page it is. A daughter tries it on her father's phone, and his page and his therapist would take it for his. */
export function SaveCard({ session, t, h = t.saveH, known, also = [], alsoSays, onTried }: { session: SessionJson; t: PlayText; h?: string; known?: string; also?: SessionJson[]; alsoSays?: string; onTried?: () => void }) {
  // "asking": there's a page on this device and its name is on the way. "away": it couldn't be reached just now.
  const [page, setPage] = useState<{ is: "none" | "asking" | "known" | "away"; name: string }>(() => {
    if (known && getKey()) return { is: "known", name: known };
    if (getKey()) return { is: "asking", name: "" };
    // This device has a page of its own that isn't the one open now: the round goes there.
    const own = ownName();
    return own ? { is: "known", name: own } : { is: "none", name: "" };
  });
  const [typed, setTyped] = useState(""), [only, setOnly] = useState(false);
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState<"no" | "room" | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [kept, setKept] = useState<string | null>(null), waiting = useUnsent();   // waiting on this device for the internet
  const coming = page.is === "none" ? pageToBe() : null;                          // a page that's made once there's internet again
  const [earlier, setEarlier] = useState(true), [tried, setTried] = useState(false), made = useRef(false);   // made: this card made the page, so it knows whose round it is
  const all = earlier ? [session, ...also] : [session], asks = page.is === "known" && !made.current && !failed && !tried;

  async function look(): Promise<string | null> {
    try {
      const me = await api<Me>("/me", { auth: getKey() });
      setPage({ is: "known", name: me.patient.name });
      return me.patient.name;
    } catch (e) {
      const gone = e instanceof ApiError && e.status === 401;
      setPage({ is: gone ? "none" : "away", name: "" });
      if (gone) return null;
      throw e;
    }
  }
  useEffect(() => { if (page.is === "asking") void look().catch(() => {}); /* offline: pressing Save tries again */ }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The rounds went out while this was still on the screen.
  useEffect(() => {
    if (kept === null || whereIs(session.sessionId) === "here") return;
    setKept(null);
    if (whereIs(session.sessionId) === "refused") { markSaved(all.map((s) => s.sessionId), false); setFailed("no"); }
    else if (kept) setSaved(kept);
    else void look().then((n) => setSaved(n ?? ""), () => setSaved(""));
  }, [kept, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

  /** They're on a page, or on their way there. The ones left out were somebody else's. */
  function settled() {
    markSaved(all.map((s) => s.sessionId));
    if (!earlier) forgetPlayed(also.map((s) => s.sessionId));
  }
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
    if (page.is === "known" && !getKey()) setKey(HERE);
    let name = page.is === "none" ? coming ?? typed.trim() : page.name;
    try {
      if (coming) await sendUnsent();             // the page this one belongs on comes first
      if (page.is === "none" && !(coming && getKey())) {
        if (coming) throw new ApiError(0, "offline", "");
        name = only ? (await onDevice()).startOwn(name) : await makePage(session, name);
        made.current = true;
        setPage({ is: "known", name });           // if a round before it fails now, trying again must not make a second page
        if (only) await addRound(session);
      } else {
        const found = page.is === "known" || coming ? name : await look();
        if (found === null) return;               // the old page is gone: ask for a name instead
        name = found;
        await addRound(session);
      }
      for (const s of all.slice(1)) await addRound(s);
      settled();
      setSaved(name);
    } catch (e) {
      if (!only && isAway(e) && keepUnsent(all, name)) { settled(); setKept(name); }
      else setFailed(e instanceof ApiError && e.code === "no_room" ? "room" : "no");
    } finally { setBusy(false); }
  }

  return (
    <section id="save" aria-labelledby="save-h" className="on-marigold flex w-full flex-col gap-3.5 rounded-3xl p-6 sm:p-7">
      <h2 id="save-h" tabIndex={-1} className="display m-0 text-[28px] leading-tight outline-none">{h}</h2>
      {saved !== null ? (
        <div role="status" className="flex flex-col items-start gap-4">
          <p className="m-0 flex items-center gap-2.5 text-[19px] font-semibold"><Check className="size-6 shrink-0" aria-hidden="true" strokeWidth={2.6} />{t.saved(saved)}</p>
          <Button asChild size="lg"><a href="/family">{t.open}</a></Button>
        </div>
      ) : kept !== null ? (
        <p id="save-kept" role="status" className="m-0 flex items-start gap-3 text-[19px] leading-normal font-semibold"><Clock className="mt-0.5 size-6 shrink-0" aria-hidden="true" strokeWidth={2.4} />{t.kept(kept)}</p>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-3.5">
          {page.is === "none" && !coming && (
            <>
              <div aria-live="polite"><p key={String(only)} className="m-0 animate-[fade-in_260ms_ease-out] text-[18px] leading-normal">{only ? t.onlyB : t.saveB}</p></div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="save-name">{t.saveName}</Label>
                {/* An example inside the field looks as if somebody had filled it in already. */}
                <p id="save-name-ex" className="m-0 text-[17px]">{t.saveNameEx}</p>
                <Input id="save-name" name="nickname" value={typed} onChange={(e) => setTyped(e.target.value)} aria-describedby="save-name-ex" maxLength={40} required pattern=".*\S.*" autoComplete="off" className="border-transparent" />
              </div>
              <label className="-my-1 flex min-h-12 w-fit cursor-pointer items-center gap-3.5 text-[18px] font-semibold"><input id="save-only" type="checkbox" role="switch" checked={only} onChange={(e) => { setOnly(e.target.checked); setFailed(null); }} className={SWITCH} />{t.only}</label>
            </>
          )}
          {asks && <p id="save-whose" className="m-0 text-[18px] leading-normal">{t.whose(page.name)}</p>}
          {tried && <p id="save-out" role="status" tabIndex={-1} className="m-0 text-[18px] leading-normal outline-none">{t.leftOut(page.name)}</p>}
          {also.length > 0 && alsoSays && <label id="save-also" className="-my-1 flex min-h-12 w-fit cursor-pointer items-center gap-3.5 text-[18px] font-semibold"><input type="checkbox" role="switch" checked={earlier} onChange={(e) => setEarlier(e.target.checked)} className={SWITCH} />{alsoSays}</label>}
          <div className="flex flex-wrap gap-3">
            <Button id="save-go" type="submit" size="lg" variant={tried ? "outline" : "default"} disabled={busy || page.is === "asking"}>
              {busy ? t.saving : coming ? t.saveTo(coming) : page.is === "known" ? t.saveTo(page.name) : page.is === "none" ? t.save : h}
            </Button>
            {asks && <Button id="save-not" type="button" size="lg" variant="outline" disabled={busy} onClick={leaveOut}>{t.trying}</Button>}
          </div>
          {failed && <p role="alert" className="m-0 text-[17px] font-semibold">{failed === "room" ? t.onlyNo : t.saveFail}</p>}
        </form>
      )}
    </section>
  );
}

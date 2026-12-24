// Save, for a round played in a browser. Nothing is sent until the button is pressed. With a family page on this device
// the round goes there; without one, the page is made from a name alone, the same way a headset's code makes one. Without
// the internet it waits on this device, and goes out by itself later (lib/unsent). With "Only on this device" switched on,
// the page is made here and nothing is ever sent (lib/on-device).
import { Check, Clock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, getKey, onDevice, setKey } from "@/lib/api";
import { HERE, ownName } from "@/lib/own";
import type { PlayText } from "@/lib/play-text";
import type { Me, SessionJson } from "@/lib/types";
import { addRound, isAway, keepUnsent, makePage, pageToBe, sendUnsent, useUnsent, whereIs } from "@/lib/unsent";

/** `known`: the name on the family page this device has, when it's already been asked for. `also`: the rounds before this one
 *  in the same sitting, which nobody could save from inside a headset; they go with it, and `alsoSays` says so. */
export function SaveCard({ session, t, h = t.saveH, known, also = [], alsoSays }: { session: SessionJson; t: PlayText; h?: string; known?: string; also?: SessionJson[]; alsoSays?: string }) {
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
  const stays = only || getKey() === HERE || (page.is === "known" && !getKey());  // nothing is sent then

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
    if (whereIs(session.sessionId) === "refused") setFailed("no");
    else if (kept) setSaved(kept);
    else void look().then((n) => setSaved(n ?? ""), () => setSaved(""));
  }, [kept, waiting]); // eslint-disable-line react-hooks/exhaustive-deps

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
        setPage({ is: "known", name });           // if a round before it fails now, trying again must not make a second page
        if (only) await addRound(session);
      } else {
        const found = page.is === "known" || coming ? name : await look();
        if (found === null) return;               // the old page is gone: ask for a name instead
        name = found;
        await addRound(session);
      }
      for (const s of also) await addRound(s);
      setSaved(name);
    } catch (e) {
      if (!only && isAway(e) && keepUnsent([session, ...also], name)) setKept(name);
      else setFailed(e instanceof ApiError && e.code === "no_room" ? "room" : "no");
    } finally { setBusy(false); }
  }

  return (
    <section id="save" aria-labelledby="save-h" className="on-marigold flex w-full flex-col gap-3.5 rounded-3xl p-6 sm:p-7">
      <h2 id="save-h" className="display m-0 text-[28px] leading-tight">{h}</h2>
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
              <label className="-my-1 flex min-h-12 w-fit cursor-pointer items-center gap-3.5 text-[18px] font-semibold"><input id="save-only" type="checkbox" role="switch" checked={only} onChange={(e) => { setOnly(e.target.checked); setFailed(null); }} className="switch [--flame:#2a1140] checked:before:!bg-white" />{t.only}</label>
            </>
          )}
          {/* The privacy page opens beside this one: the round is only in this tab until it's saved. */}
          {!stays && <p id="save-goes" className="m-0 text-[16px] leading-snug">{t.goes} <a href="/docs/privacy" target="_blank" rel="noopener" className="font-semibold text-inherit underline underline-offset-3">{t.goesMore}</a></p>}
          {also.length > 0 && alsoSays && <p id="save-also" className="m-0 text-[18px] leading-normal">{alsoSays}</p>}
          <Button id="save-go" type="submit" size="lg" className="self-start" disabled={busy || page.is === "asking"}>
            {busy ? t.saving : coming ? t.saveTo(coming) : page.is === "known" ? t.saveTo(page.name) : page.is === "none" ? t.save : h}
          </Button>
          {failed && <p role="alert" className="m-0 text-[17px] font-semibold">{failed === "room" ? t.onlyNo : t.saveFail}</p>}
        </form>
      )}
    </section>
  );
}

// Save, for a round played in a browser. Nothing is sent until the button is pressed. With a family page on this device
// the round goes there; without one, the page is made from a name alone, the same way a headset's code makes one.
import { Check } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, getKey, setKey } from "@/lib/api";
import type { PlayText } from "@/lib/play-text";
import type { Me, SessionJson } from "@/lib/types";

const newDeviceId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Makes a family page with this round on it; the key stays in this browser. */
export async function makePage(session: SessionJson, name: string): Promise<string> {
  const { pairCode } = await api<{ pairCode: string }>("/sessions", { method: "POST", body: { deviceId: newDeviceId(), session } });
  const made = await api<{ familyKey: string; patient: { name: string } }>("/pair", { method: "POST", body: { code: pairCode, name } });
  setKey(made.familyKey);
  return made.patient.name;
}

/** `known`: the name on the family page this device has, when it's already been asked for. `also`: the rounds before this one
 *  in the same sitting, which nobody could save from inside a headset; they go with it, and `alsoSays` says so. */
export function SaveCard({ session, t, known, also = [], alsoSays }: { session: SessionJson; t: PlayText; known?: string; also?: SessionJson[]; alsoSays?: string }) {
  // "asking": there's a page on this device and its name is on the way. "away": it couldn't be reached just now.
  const [page, setPage] = useState<{ is: "none" | "asking" | "known" | "away"; name: string }>(() => (known && getKey() ? { is: "known", name: known } : { is: getKey() ? "asking" : "none", name: "" }));
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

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

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const add = (s: SessionJson) => api("/me/import", { method: "POST", auth: getKey(), body: { session: s } });
      let name = page.name;
      if (page.is === "none") {
        name = await makePage(session, typed.trim());
        setPage({ is: "known", name });           // if a round before it fails now, trying again must not make a second page
      } else {
        const found = page.is === "known" ? page.name : await look();
        if (found === null) return;               // the old page is gone: ask for a name instead
        name = found;
        await add(session);
      }
      for (const s of also) await add(s);         // saving one twice is harmless: the page keeps the first
      setSaved(name);
    } catch { setFailed(true); } finally { setBusy(false); }
  }

  return (
    <section id="save" aria-labelledby="save-h" className="on-marigold flex w-full flex-col gap-3.5 rounded-3xl p-6 sm:p-7">
      <h2 id="save-h" className="display m-0 text-[28px] leading-tight">{t.saveH}</h2>
      {saved !== null ? (
        <div role="status" className="flex flex-col items-start gap-4">
          <p className="m-0 flex items-center gap-2.5 text-[19px] font-semibold"><Check className="size-6 shrink-0" aria-hidden="true" strokeWidth={2.6} />{t.saved(saved)}</p>
          <Button asChild size="lg"><a href="/family">{t.open}</a></Button>
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-3.5">
          {page.is === "none" && (
            <>
              <p className="m-0 text-[18px] leading-normal">{t.saveB}</p>
              <div className="flex flex-col gap-2">
                <Label htmlFor="save-name">{t.saveName}</Label>
                <Input id="save-name" name="nickname" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.saveNamePh} maxLength={40} required pattern=".*\S.*" autoComplete="off" className="border-transparent" />
              </div>
            </>
          )}
          {also.length > 0 && alsoSays && <p id="save-also" className="m-0 text-[18px] leading-normal">{alsoSays}</p>}
          <Button id="save-go" type="submit" size="lg" className="self-start" disabled={busy || page.is === "asking"}>
            {busy ? t.saving : page.is === "known" ? t.saveTo(page.name) : page.is === "none" ? t.save : t.saveH}
          </Button>
          {failed && <p role="alert" className="m-0 text-[17px] font-semibold">{t.saveFail}</p>}
        </form>
      )}
    </section>
  );
}

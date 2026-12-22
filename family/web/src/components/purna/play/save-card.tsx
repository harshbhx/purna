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

/** `known`: the name on the family page this device has, when it's already been asked for. */
export function SaveCard({ session, t, known }: { session: SessionJson; t: PlayText; known?: string }) {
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
      if (page.is === "none") setSaved(await makePage(session, typed.trim()));
      else {
        const name = page.is === "known" ? page.name : await look();
        if (name === null) return;                // the old page is gone: ask for a name instead
        await api("/me/import", { method: "POST", auth: getKey(), body: { session } });
        setSaved(name);
      }
    } catch { setFailed(true); } finally { setBusy(false); }
  }

  return (
    <section id="save" aria-labelledby="save-h" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 id="save-h" className="m-0 text-[21px] leading-tight">{t.saveH}</h2>
      {saved !== null ? (
        <div role="status" className="flex flex-col items-start gap-4">
          <p className="m-0 flex items-center gap-2 text-[17px]"><Check className="size-5 shrink-0 text-flame" aria-hidden="true" />{t.saved(saved)}</p>
          <Button asChild variant="flame" size="lg"><a href="/family" className="no-underline">{t.open}</a></Button>
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-col gap-3">
          {page.is === "none" && (
            <>
              <p className="m-0 text-[16px] text-muted-foreground">{t.saveB}</p>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="save-name" className="text-[16px]">{t.saveName}</Label>
                <Input id="save-name" name="nickname" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.saveNamePh} maxLength={40} required pattern=".*\S.*" autoComplete="off" className="h-12 text-[17px]" />
              </div>
            </>
          )}
          <Button id="save-go" type="submit" variant="flame" size="lg" className="self-start" disabled={busy || page.is === "asking"}>
            {busy ? t.saving : page.is === "known" ? t.saveTo(page.name) : page.is === "none" ? t.save : t.saveH}
          </Button>
          {failed && <p role="alert" className="m-0 text-[16px] font-semibold text-danger">{t.saveFail}</p>}
        </form>
      )}
    </section>
  );
}

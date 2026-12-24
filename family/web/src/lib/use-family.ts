// The family page on this device, if there is one, for a round about to be played: its name, the rounds saved there, and
// the round their therapist chose. That choice is for one round, so it's either waiting, being played, or gone.
import { useEffect, useState } from "react";
import { api, getKey } from "./api";
import { newcomer } from "./new-person";
import type { Me, Plan } from "./types";

export function useFamily() {
  const [page, setPage] = useState<Me | null>(null);
  const [chosen, setChosen] = useState<{ plan: Plan; used: boolean } | null>(null);
  useEffect(() => {
    const auth = newcomer() ? null : getKey();                     // somebody new at a therapist's isn't the family whose page is here
    if (auth) api<Me>("/me", { auth }).then((me) => { setPage(me); if (me.plan) setChosen({ plan: me.plan, used: false }); }, () => { /* offline, or the page is gone: the usual round */ });
    // Signed out in another tab, or another page opened there: a round isn't saved under this one's name any more.
    const on = () => { if (getKey() !== auth) setPage(null); };
    window.addEventListener("storage", on);
    window.addEventListener("pageshow", on);
    return () => { window.removeEventListener("storage", on); window.removeEventListener("pageshow", on); };
  }, []);
  const waiting = chosen && !chosen.used ? chosen.plan : null;
  return {
    page, waiting,
    /** The therapist's choice for the round now on the table. */
    playing: chosen?.used ? chosen.plan : null,
    /** Starts a round: a waiting choice becomes the one being played, and one already played is gone. */
    take: () => setChosen(waiting && { plan: waiting, used: true }),
    /** Its round was left before anything was kept, or was somebody else's try: it goes on waiting. `plan`: another round has
     *  been played since, so this one says which it was. */
    giveBack: (plan?: Plan) => setChosen((c) => (plan ? { plan, used: false } : c && { ...c, used: false })),
    /** Sets the choice aside, for the usual round. */
    drop: () => setChosen(null),
  };
}

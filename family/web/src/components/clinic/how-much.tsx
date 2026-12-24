// How much to practise: about so many minutes, on so many days a week. Until a therapist says, it's Purna's own ten minutes on most
// days. What's set here stands in place of that wherever the family reads an amount, and beside what they did on this page.
import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { amountWords } from "@/lib/practice";
import { amountFor } from "@/lib/ten-minutes";
import type { Amount } from "@/lib/types";
import { MINUTES } from "../../../../src/lib/plan";
import { Choice } from "./parts";

export type AmountForm = Omit<Amount, "setAt">;
const DAYS = [1, 2, 3, 4, 5, 6, 7];

export function HowMuch({ amount, example, onSave }: { amount: Amount | null; example: boolean; /** Null: Purna's own again. Throws with a plain message when it can't be saved. */ onSave: (a: AmountForm | null) => Promise<void> }) {
  const [draft, setDraft] = useState<AmountForm | null>(null), [open, setOpen] = useState(false), [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  // Most days, in Purna's own words, begins as five of them.
  const f = draft ?? (amount ? { minutes: amount.minutes, days: amount.days } : { minutes: 10, days: 5 }), set = (x: Partial<AmountForm>) => { setDraft({ ...f, ...x }); setMsg(null); };
  const save = async (to: AmountForm | null) => {
    try {
      await onSave(to);
      setDraft(null);
      setOpen(false);
      const words = to ? `${amountWords(amountFor({ amount: { ...to, setAt: "" } }))}, on their page and after a round` : "Purna’s own words again";
      setMsg({ kind: "success", text: example ? `Example only, not saved. The family would read ${words}.` : `Saved. The family reads ${words}.` });
    } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  };
  return (
    <section id="amount" aria-labelledby="amount-h" className="on-dusk scroll-mt-32 rounded-[28px] p-5 sm:p-8">
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div className="min-w-0">
          <h3 id="amount-h" tabIndex={-1} className="display m-0 text-[23px] leading-tight outline-none">How much</h3>
          <p id="amount-now" className="m-0 mt-2 text-[19px] leading-snug font-semibold">{amount ? `Set by you on ${fmtDate(amount.setAt)}: ${amountWords(amountFor({ amount }))}.` : `Purna suggests: ${amountWords(amountFor())}.`}</p>
          <p className="m-0 mt-1.5 max-w-[60ch] text-[16px]">No study has compared amounts, so you decide what suits them. The family reads yours in place of Purna’s, and that resting days are fine.</p>
          {!amount && !open && <Button id="amount-open" size="lg" className="mt-5" onClick={() => { setOpen(true); setMsg(null); }}>Set the amount</Button>}
          {msg && <Alert id="amount-said" className="mt-5" variant={msg.kind}>{msg.kind === "success" && <Check aria-hidden="true" />}{msg.text}</Alert>}
        </div>
        {(amount || open) && (
          <form id="amount-form" onSubmit={(e: FormEvent) => { e.preventDefault(); void save(f); }} className="flex min-w-0 flex-col gap-6">
            <Choice name="amount-minutes" legend="Minutes a day, about" value={f.minutes} options={MINUTES.map((m) => [m, String(m)])} onChange={(minutes) => set({ minutes })} />
            <Choice name="amount-days" legend="Days a week" value={f.days} options={DAYS.map((d) => [d, String(d)])} onChange={(days) => set({ days })} />
            <p id="amount-sum" aria-live="polite" className="m-0 max-w-[60ch] text-[16px]"><b className="font-semibold">That’s about {f.minutes * f.days} minutes a week.</b> The studies that found something used 250 or more in all, on other tasks. <a href="/docs/therapists#how-much">What’s known about amounts</a></p>
            <div className="flex flex-wrap gap-2.5"><Button type="submit" size="lg">{amount ? "Update the amount" : "Set the amount"}</Button>{amount ? <Button id="amount-clear" type="button" size="lg" variant="outline" onClick={() => void save(null)}>Back to Purna’s own</Button> : <Button type="button" size="lg" variant="outline" onClick={() => { setOpen(false); setDraft(null); }}>Cancel</Button>}</div>
          </form>
        )}
      </div>
    </section>
  );
}

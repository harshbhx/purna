// What a therapist takes with them: a progress note to check and paste into their own records, one printed page, and the
// numbers as a file.
import { Download, Printer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toCsv } from "@/lib/csv";
import { progressNote } from "@/lib/progress-note";
import type { Amount, NoticedDay, Plan, SessionCard, SessionJson, Standing } from "@/lib/types";
import { CopyButton } from "./parts";

/** Saves someone's rounds as a CSV file. */
export function downloadCsv(name: string, sessions: SessionJson[], before: SessionCard[] = []): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([toCsv(sessions, before)], { type: "text/csv;charset=utf-8" }));
  a.download = `purna-${name.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "rounds"}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function TakeAway({ name, sessions, before, plan, standing, amount, noticed, copiedAt, words, onWords, onPrint }: { name: string; sessions: SessionJson[]; before?: SessionCard[]; plan: Plan | null; standing: Standing | null; amount: Amount | null; noticed: NoticedDay[]; /** When the page was opened from a file. */ copiedAt?: string; /** Their own, for the top of the printed page. */ words: string; onWords: (words: string) => void; onPrint: () => void }) {
  const [headings, setHeadings] = useState(true), written = useMemo(() => progressNote({ name, sessions, before, plan, standing, amount, noticed, headings, copiedAt }), [name, sessions, before, plan, standing, amount, noticed, headings, copiedAt]);
  const [text, setText] = useState(written), changed = text !== written;
  useEffect(() => setText(written), [written]);
  return (
    <div className="grid items-start gap-x-10 gap-y-7 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <Label htmlFor="progress-note">Progress note</Label>
          <label className="flex min-h-9 items-center gap-3 text-[16px]"><input id="note-headings" type="checkbox" className="switch" checked={headings} onChange={(e) => setHeadings(e.target.checked)} />With headings (SOAP)</label>
        </div>
        <Textarea id="progress-note" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-describedby="progress-note-help" className="max-h-[720px] min-h-[430px] bg-background text-[16px] leading-[1.6] [field-sizing:content]" />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <CopyButton id="copy-note" text={text} label="Copy the note" size="lg" />
          {changed && <Button variant="link" className="px-0" onClick={() => setText(written)}>Start again from the numbers</Button>}
        </div>
        <p id="progress-note-help" className="m-0 mt-3 max-w-[64ch] text-[15.5px] text-muted-foreground">Written from the numbers. Check it and change what you like before you use it: nothing you type here is saved or sent.</p>
      </div>
      <div className="grid gap-7 sm:grid-cols-2 xl:grid-cols-1">
        <div><h3 className="m-0 font-sans text-[18px] font-semibold tracking-normal">One page for the file</h3><p className="m-0 mt-1 mb-3.5 max-w-[46ch] text-[16px] text-muted-foreground">The top half takes a doctor twenty seconds. The rest is for the record. On A4 or Letter, with a line to sign.</p>
          <Label htmlFor="sheet-words">Your words, at the top of it</Label>
          <Textarea id="sheet-words" value={words} maxLength={220} onChange={(e) => onWords(e.target.value)} aria-describedby="sheet-words-help" className="mt-2 min-h-24 bg-background text-[16px]" />
          <p id="sheet-words-help" className="m-0 mt-1.5 mb-3.5 max-w-[46ch] text-[15.5px] text-muted-foreground">What you’d tell their doctor in one breath. Left empty, two lines are printed to write on. It’s kept nowhere.</p>
          <Button variant="outline" size="lg" onClick={onPrint}><Printer />Print the report</Button></div>
        <div><h3 className="m-0 font-sans text-[18px] font-semibold tracking-normal">Every number, as a file</h3><p className="m-0 mt-1 mb-3.5 max-w-[46ch] text-[16px] text-muted-foreground">One row for each round, for a spreadsheet or your own analysis.</p><Button variant="outline" size="lg" onClick={() => downloadCsv(name, sessions, before)}><Download />Download CSV</Button></div>
      </div>
    </div>
  );
}

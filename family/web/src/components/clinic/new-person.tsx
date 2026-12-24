// Someone new, started by the therapist: three questions before the first round, one button after it, and then the page is
// handed to the family, who scan one code. Nothing is sent before that button is pressed (lib/new-person.ts).
import { Share } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Flower } from "@/components/brand/flower";
import { Qr } from "@/components/family/qr";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getKey } from "@/lib/api";
import { flowerOf } from "@/lib/flower";
import { fmtWhen } from "@/lib/format";
import { getReady, makeTheirPage, newcomer, noNewcomer, theirRounds } from "@/lib/new-person";
import { ownName } from "@/lib/own";
import { sessionSide, unsaved } from "@/lib/session";
import { startHref } from "@/lib/start";
import type { SessionJson } from "@/lib/types";
import { Choice, CopyButton } from "./parts";

/** Their yes, asked in the room. It's the one thing Purna can't see for itself. */
function Agreed({ id, on, set }: { id: string; on: boolean; set: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3.5 text-[17px] leading-normal">
      <input id={id} type="checkbox" required checked={on} onChange={(e) => set(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#2a1140] dark:accent-[#ffb11a]" />
      <span><b className="font-semibold">They agree, or their family does.</b> The rounds are kept on Purna’s server, maybe in another country. The family can delete all of it with one button. <a href="/docs/privacy" target="_blank" rel="noopener">Privacy, in full</a></span>
    </label>
  );
}
function Name({ id, value, set, focus = false }: { id: string; value: string; set: (v: string) => void; focus?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Their name</Label>
      <p id={`${id}-more`} className="m-0 text-[16px] opacity-80">The family sees it on their page. A first name is enough.</p>
      <Input id={id} value={value} onChange={(e) => set(e.target.value)} aria-describedby={`${id}-more`} maxLength={40} required pattern=".*\S.*" autoComplete="off" autoFocus={focus} />
    </div>
  );
}

/** Before the round: who, which side, and whether they agree. Then the table. */
export function NewPersonDialog({ open, onClose, go = (to) => location.assign(to) }: { open: boolean; onClose: () => void; go?: (to: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && <DialogContent><Ask go={go} /></DialogContent>}
    </Dialog>
  );
}
function Ask({ go }: { go: (to: string) => void }) {
  const [name, setName] = useState(""), [side, setSide] = useState<"L" | "R">("L"), [agreed, setAgreed] = useState(false), left = unsaved(true).length;
  const start = (e: FormEvent) => { e.preventDefault(); if (!name.trim() || !agreed) return; getReady({ name, side, agreed }); go(startHref()); };
  return (
    <form id="new-person" onSubmit={start} className="flex flex-col gap-6">
      <DialogHeader><DialogTitle>Start with someone new</DialogTitle><DialogDescription>Play the first round together, on this device. After it, press To your list: you’re back here, and their page is one button away.</DialogDescription></DialogHeader>
      <Name id="new-name" value={name} set={setName} focus />
      <Choice name="new-side" legend="Which side do they miss?" value={side} options={[["L", "Left"], ["R", "Right"]]} onChange={setSide} />
      <Agreed id="new-agreed" on={agreed} set={setAgreed} />
      {left > 0 && <Alert id="new-left">{left === 1 ? "A round played in this tab isn’t kept anywhere yet, and goes when you start." : `${left} rounds played in this tab aren’t kept anywhere yet, and go when you start.`} <a href="/doctor#played">Look at {left === 1 ? "it" : "them"} first</a></Alert>}
      {(getKey() || ownName() !== null) && <Alert id="new-other">A family’s page is open on this device too. Their round doesn’t go there: after it, press To your list.</Alert>}
      <Button type="submit" size="lg" className="self-start max-sm:w-full">Play the first round</Button>
    </form>
  );
}

/** On the list, while somebody new hasn't got a page yet: the round still to play, or the page still to make. */
export function NextUp() {
  const [who, setWho] = useState(newcomer);
  if (!who) return null;
  const played = theirRounds(who).length > 0;
  return (
    <section id="next-up" aria-labelledby="next-up-h" className="on-petal flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[28px] p-5 sm:p-7">
      <div className="min-w-0 flex-[1_1_280px]"><h2 id="next-up-h" className="display m-0 text-[25px] leading-tight">{played ? `${who.name} hasn’t got a page yet` : `Ready for ${who.name}`}</h2><p className="m-0 mt-1 text-[17px]">{played ? "Their round is still in this tab, and nowhere else." : "The first round is next."}</p></div>
      <div className="flex flex-wrap gap-2.5"><Button asChild size="lg"><a href={played ? "/doctor#played" : startHref()}>{played ? "Make their page" : "Play the first round"}</a></Button><Button size="lg" variant="outline" onClick={() => { noNewcomer(); setWho(null); }}>Never mind</Button></div>
    </section>
  );
}

/** After the round: their page, made with the rounds that were theirs. Somebody who came here by themselves, to see their own
 *  round the way a therapist does, only sees a question they can pass by. */
export function KeepThem({ onNobody, onMade }: { /** They aren't who was expected. */ onNobody: () => void; onMade: (made: { key: string; token: string; expiresAt: string; name: string; rounds: SessionJson[] }) => void }) {
  const [who, setWho] = useState(newcomer), rounds = theirRounds(who), id = useId();
  const [open, setOpen] = useState(!!who), [name, setName] = useState(who?.name ?? ""), [agreed, setAgreed] = useState(!!who?.agreed), [out, setOut] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState<string | null>(null), theirs = rounds.filter((s) => !out.includes(s.sessionId));
  useEffect(() => { if (open && !who) document.getElementById("keep-name")?.focus(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rounds.length) return null;
  const make = async (e: FormEvent) => {
    e.preventDefault();
    if (!theirs.length) return setFailed("Tick at least one round.");
    setBusy(true);
    setFailed(null);
    try {
      const made = await makeTheirPage({ name: name.trim(), side: sessionSide(theirs[0]), agreed, since: who?.since ?? Date.parse(rounds[rounds.length - 1].startedAt), key: who?.key }, theirs);
      onMade({ ...made, name: name.trim(), rounds: theirs });
    } catch (x) { setWho(newcomer()); setFailed(`${(x as Error).message} The round is safe in this tab.`); setBusy(false); }
  };
  if (!open) return (
    <section id="keep-them" aria-labelledby={`${id}-h`} className="on-marigold flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[28px] p-5 sm:px-8 sm:py-6">
      <div><h2 id={`${id}-h`} className="display m-0 text-[25px] leading-tight">Is this someone you treat?</h2><p className="m-0 mt-1 text-[17px]">Give them a page: the family gets it with one code, and they join your list.</p></div>
      <Button size="lg" onClick={() => setOpen(true)}>Make their page</Button>
    </section>
  );
  return (
    <section id="keep-them" aria-labelledby={`${id}-h`} className="on-marigold rounded-[28px] p-5 sm:p-8 [overflow-wrap:anywhere]">
      <form onSubmit={(e) => void make(e)} className="flex max-w-[640px] flex-col gap-5">
        <div><h2 id={`${id}-h`} className="display m-0 text-[clamp(27px,2.6vw,34px)] leading-[1.1]">{who ? `Was this ${who.name}?` : "Make their page"}</h2><p className="m-0 mt-2 text-[17px] leading-normal">{who ? "Then make their page. " : ""}The family gets it with one code, and they join your list.</p></div>
        {!who && <Name id="keep-name" value={name} set={setName} />}
        {rounds.length > 1 && (
          <fieldset id="keep-rounds" className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-1 p-0 text-[17px] font-semibold">Which rounds were theirs?</legend>
            <p className="m-0 mb-2 text-[16px]">Leave out one you played to show them how.</p>
            {rounds.map((s) => (
              <label key={s.sessionId} className="flex min-h-14 cursor-pointer items-center gap-3.5 border-t border-[#2a1140]/25 py-2 text-[17px]">
                <input type="checkbox" checked={!out.includes(s.sessionId)} onChange={(e) => setOut((x) => (e.target.checked ? x.filter((i) => i !== s.sessionId) : [...x, s.sessionId]))} className="size-5 shrink-0 accent-[#2a1140]" />
                <span aria-hidden="true" className="size-10 shrink-0"><Flower petals={flowerOf(s)} ground="light" /></span>
                <span className="tabular-nums">{fmtWhen(s.startedAt)}: {s.near.leftHits} of {s.near.leftTotal} on the left, {s.near.rightHits} of {s.near.rightTotal} on the right</span>
              </label>
            ))}
          </fieldset>
        )}
        {!who?.agreed && <Agreed id="keep-agreed" on={agreed} set={setAgreed} />}
        <div className="flex flex-wrap gap-3">
          <Button id="keep-go" type="submit" size="lg" disabled={busy}>{busy ? "Making it…" : failed ? "Try again" : who ? `Make ${who.name}’s page` : "Make their page"}</Button>
          {who && !who.key && <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => { noNewcomer(); setWho(null); setOpen(false); setName(""); setAgreed(false); onNobody(); }}>No, somebody else</Button>}
        </div>
        {failed && <p role="alert" className="m-0 text-[17px] font-semibold">{failed}</p>}
      </form>
    </section>
  );
}

/** The family's page, waiting to be handed over. The code holds the only key there is, so it stays until the therapist says
 *  they have it, and goes from this device then. For somebody who isn't in the room there's the phone's own way of sending: a
 *  "WhatsApp" button would put the key into a web address of somebody else's. */
export function HandOver({ name, familyKey, onDone }: { name: string; familyKey: string; onDone: () => void }) {
  const url = `${location.origin}/join#k=${familyKey}`, words = `${name}’s practice page, with the first round on it. Open it on your phone and keep this message: the link is the way in.`;
  const canShare = typeof navigator !== "undefined" && !!navigator.share;
  return (
    <section id="hand-over" aria-labelledby="hand-over-h" className="no-print on-marigold rounded-[28px] p-5 sm:p-8 [overflow-wrap:anywhere]">
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,250px)] md:items-center">
        <div className="flex flex-col items-start gap-3">
          <h2 id="hand-over-h" tabIndex={-1} className="display m-0 text-[clamp(27px,2.6vw,34px)] leading-[1.1] outline-none">Now give the family {name}’s page</h2>
          <p className="m-0 max-w-[56ch] text-[18px] leading-normal">Let them point their phone’s camera at the square. The page opens there with today’s round on it, and the next rounds are saved to it.</p>
        </div>
        <Qr text={url} label={`The code that opens ${name}’s page`} className="mx-auto max-w-[250px] md:row-span-2" />
        <div className="flex flex-col items-start gap-4">
          <div className="flex flex-wrap gap-2.5">
            <Button id="hand-over-done" size="lg" onClick={onDone}>They have it</Button>
            {canShare && <Button size="lg" variant="outline" onClick={() => { navigator.share({ title: `${name}’s practice page`, text: words, url }).catch(() => { /* they closed the menu */ }); }}><Share />Send it to them</Button>}
            <CopyButton text={url} label="Copy the link" variant="outline" size="lg" />
          </div>
          <p className="m-0 max-w-[56ch] text-[16.5px] leading-normal">It’s the only key to their page, and whoever has it can add to the page or delete it. So wait until it’s open on their phone. Then this device forgets it, and keeps only your own link.</p>
        </div>
      </div>
    </section>
  );
}

/** Just handed over. "They have it" ends the only key there is, and it stands right beside the square, so until this page is closed one
 *  press too soon can be taken back. */
export function HandedOver({ name, onAgain }: { name: string; onAgain: () => void }) {
  useEffect(() => document.getElementById("handed-over-h")?.focus({ preventScroll: true }), []);
  return (
    <section id="handed-over" aria-labelledby="handed-over-h" className="no-print on-petal flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[28px] p-5 sm:p-7">
      <div className="min-w-0 flex-[1_1_280px]"><h2 id="handed-over-h" tabIndex={-1} className="display m-0 text-[25px] leading-tight outline-none">The family has {name}’s page</h2><p className="m-0 mt-1 text-[17px]">Isn’t it open on their phone yet? Until you close this page, you can show the square once more.</p></div>
      <Button id="show-again" size="lg" variant="outline" onClick={onAgain}>Show it again</Button>
    </section>
  );
}

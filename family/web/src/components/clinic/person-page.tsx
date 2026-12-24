// One person, in the order a therapist asks: has it changed, what stands out, show me the search, how has it gone over the
// weeks, what happens at home, what next, and what do I take with me.
import { ArrowLeft, Pencil, Printer } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ReferenceCard } from "@/components/purna/reference-card";
import { SummarySheet } from "@/components/purna/summary-sheet";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { callThem, daysBetween, type Person } from "@/lib/clinic";
import { starterFor, starters, type Starter } from "@/lib/family-note";
import { fmtDate } from "@/lib/format";
import { checksOf, countWords, practiceOf } from "@/lib/checks";
import { progressNote } from "@/lib/progress-note";
import { patientSide } from "@/lib/session";
import type { DoctorData, Note, Plan } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CheckPart } from "./check-part";
import { Course } from "./course";
import { FindingsList } from "./findings-list";
import { FirstLook } from "./first-look";
import { HowMuch, type AmountForm } from "./how-much";
import { HomeNotes } from "./home-notes";
import { Lately, Reasons } from "./lately";
import { NextRound, type PlanForm } from "./next-round";
import { Numbers } from "./numbers";
import { CopyButton, Part } from "./parts";
import { RoundStrip, SearchPlayer } from "./search-player";
import { TakeAway } from "./take-away";

const PARTS: [string, string][] = [["findings", "Findings"], ["search", "Search"], ["course", "Over time"], ["check", "Checks"], ["home", "At home"], ["next", "Next round"], ["notes", "Notes"], ["take", "Take away"], ["numbers", "Numbers"]];

export interface PersonActions { savePlan: (f: PlanForm) => Promise<void>; /** The one that stands, or the one for the next round. */ clearPlan: (stands: boolean) => Promise<void>; /** Null: Purna's own again. */ saveAmount: (a: AmountForm | null) => Promise<void>; sendNote: (text: string) => Promise<void>; /** A note this link wrote. */ takeBack: (id: string) => Promise<void> }

export function PersonPage({ person, data, mode, nobody = false, top, onBack, onEdit, actions }: {
  person: Person; data: DoctorData; mode: "clinic" | "example" | "played" | /** Kept on this device alone. */ "here"; /** Rounds played in this tab, and nobody has said by whom. */ nobody?: boolean; /** What comes before anything else: a page to make, or to hand over. */ top?: ReactNode; /** To the list, on a phone. */ onBack?: () => void; onEdit?: () => void; actions: PersonActions;
}) {
  const ss = data.sessions, older = data.before ?? [], name = callThem(person), latest = ss[0], oldest = (older[older.length - 1] ?? ss[ss.length - 1])?.startedAt ?? "", side = patientSide(ss), noticed = data.noticed ?? [], plan = data.plan ?? null, standing = data.standing ?? null, amount = data.amount ?? null;
  // Practice and checks are read apart: only a check can be laid beside another as it stands.
  const practice = useMemo(() => practiceOf(ss), [ss]), checks = useMemo(() => checksOf(ss), [ss]), start = practice[0] ?? latest;
  const [show, setShow] = useState(start?.sessionId ?? ""), [compare, setCompare] = useState<string | null>(practice.length > 1 ? practice[practice.length - 1].sessionId : null), [printing, setPrinting] = useState(false), [words, setWords] = useState(""), [begin, setBegin] = useState<{ id: Starter["id"]; n: number } | null>(null), [asked, setAsked] = useState(0);
  const parts = PARTS.filter(([id]) => ss.length > 0 || id === "next" || id === "notes"), here = useHere(parts.map(([id]) => id));
  const see = useCallback((round: string, beside?: string | null) => { setShow(round); if (beside !== undefined) setCompare(beside); go("search"); }, []);
  usePrint(printing, () => setPrinting(false));
  const ends = daysBetween(Date.now(), data.expiresAt);

  return (
    <>
      <div className="no-print clinic-bar">
        <div className="mx-auto flex min-h-16 max-w-[1560px] items-center gap-3 px-4 py-2 sm:px-7 xl:px-10">
          {onBack && <Button variant="ghost" size="icon" aria-label="Everyone on your list" onClick={onBack} className="-ml-2"><ArrowLeft /></Button>}
          <nav aria-label="On this page" className="clinic-nav">{parts.map(([id, words]) => <button key={id} type="button" aria-current={here === id || undefined} onClick={() => go(id)}>{words}</button>)}</nav>
          {ss.length > 0 && (
            <div className="ml-auto hidden shrink-0 items-center gap-2 md:flex">
              <CopyButton text={() => progressNote({ name, sessions: ss, before: data.before, plan, standing, amount, noticed, headings: true, copiedAt: data.copiedAt })} label="Copy note" variant="outline" />
              <Button id="print-summary" variant="outline" onClick={() => setPrinting(true)}><Printer />Print</Button>
            </div>
          )}
        </div>
      </div>

      <div id="view" className="mx-auto flex max-w-[1560px] flex-col gap-14 px-4 pt-7 pb-20 sm:px-7 md:gap-[72px] xl:px-10">
        <div className="flex flex-col gap-5">
          <div className="flex items-start justify-between gap-x-4">
            <div className="min-w-0">
              <h1 id="who" tabIndex={-1} aria-label={`${name}: Purna practice`} className="display m-0 text-[clamp(32px,3.2vw,44px)] leading-none outline-none [overflow-wrap:anywhere]">{name}</h1>
              <p id="span" className="m-0 mt-2.5 text-[17px] text-muted-foreground">
                {ss.length === 0 ? "No rounds yet." : `${countWords([...ss, ...older])}, ${ss.length > 1 ? `${fmtDate(oldest)} to ` : ""}${fmtDate(latest.startedAt)}. Practising for the ${side === "R" ? "right" : "left"} side.`}
                {(data.total ?? 0) > ss.length && ` The newest ${ss.length} are here in full. The ones before them count in what’s said, and the family’s own download has them all.`}
                {mode === "clinic" && <> <span className={cn(ends <= 2 && "font-semibold text-foreground")}>This link works until {fmtDate(data.expiresAt, { weekday: "long", day: "numeric", month: "long" })}.</span></>}
              </p>
            </div>
            {onEdit && <Button variant="ghost" className="no-print -mr-2 text-[16px] max-sm:w-11 max-sm:px-0" onClick={onEdit}><Pencil /><span className="max-sm:sr-only">Rename or remove</span></Button>}
          </div>
          {mode === "here" && <Alert id="here-banner" className="py-3 text-[16px]"><p className="m-0">This page is only on this device. Nothing on it is sent unless the family lets somebody watch a round, and your notes stay here too. {data.copiedAt && <span id="here-copied">It was opened from a file on {fmtDate(data.copiedAt, { day: "numeric", month: "long", year: "numeric" })}, and anyone can change a file. Ask the family before you rely on what came with it. </span>}<a href="/family#therapist">Back to the family’s page</a></p></Alert>}
          {(mode === "example" || nobody) && <Alert id="demo-banner" variant="warn" className="py-3 text-[16px]">{mode === "played" ? "The rounds you played in this browser tab, the way a therapist would see them. Nothing was sent to show this." : "An example: rounds by a simulated player, not a real person. Nothing you do here is saved."}</Alert>}
          {top}
          {mode !== "played" && <Reasons person={person} data={data} onWrite={(kind) => { setBegin((b) => ({ id: starterFor(kind), n: (b?.n ?? 0) + 1 })); go("notes"); }} onNext={() => go("next")} />}
          <FirstLook sessions={practice} before={data.before} />
          {ss.length > 0 && mode !== "played" && <div className="mt-3"><Lately data={data} onGo={go} /></div>}
        </div>

        {ss.length > 0 && (
          <>
            <Part id="findings" title="What the rounds show" lede="Each finding comes from one rule you can open and check. None of them is a diagnosis."><FindingsList sessions={ss} before={data.before} onSee={see} /></Part>
            <Part id="search" title={ss.length > 1 ? "The search, then and now" : "The search"} lede="The table from above. The line joins what was found, in order.">
              {ss.length > 1 && <RoundStrip sessions={ss} show={show} compare={compare} onShow={setShow} onCompare={setCompare} />}
              <SearchPlayer sessions={ss} show={show} compare={compare} onShow={setShow} onCompare={setCompare} />
            </Part>
            <Part id="course" title="Over time" lede={ss.length > 1 ? "Point at a day to read it, or move along the slider. Every chart shows the same days, in the same places." : undefined}><Course sessions={practice} side={side} name={name} onSee={see} /></Part>
            <Part id="check" title="Checks" lede="The same kind of table every time, so these can be compared as they stand."><CheckPart checks={checks} onSee={see} onAsk={mode === "played" ? undefined : () => { setAsked((n) => n + 1); go("next"); }} /></Part>
            <Part id="home" title="At home" lede="What the family noticed on ordinary days, over the last four weeks."><HomeNotes noticed={noticed} sessions={ss} name={name} /></Part>
          </>
        )}
        <Part id="next" title="Set their practice">
          <div className="flex flex-col gap-4">
            <NextRound sessions={ss} plan={plan} standing={standing} example={mode === "example" || mode === "played"} ask={asked} onSave={actions.savePlan} onClear={actions.clearPlan} />
            <HowMuch amount={amount} example={mode === "example" || mode === "played"} onSave={actions.saveAmount} />
          </div>
        </Part>
        <Part id="notes" title="Write to the family" lede="They see it on their page, with the date. A short note is plenty."><FamilyNotes notes={data.notes} begin={begin} from={starters(name, data)} example={mode === "example" || mode === "played"} onSend={actions.sendNote} onTakeBack={actions.takeBack} /></Part>
        {ss.length > 0 && (
          <>
            <Part id="take" title="Take it with you"><TakeAway name={name} sessions={ss} before={data.before} plan={plan} standing={standing} amount={amount} noticed={noticed} copiedAt={data.copiedAt} words={words} onWords={setWords} onPrint={() => setPrinting(true)} /></Part>
            <Part id="numbers" title="Every number"><div className="flex flex-col gap-10"><Numbers sessions={ss} show={show} onSee={see} /><ReferenceCard sessions={ss} /></div></Part>
          </>
        )}
        <p className="m-0 max-w-[80ch] border-t-2 border-border pt-6 text-[16px] text-muted-foreground">Practice results, not a diagnostic test. Purna isn’t a medical device. It’s been tested so far only with simulated players, and <a href="/pilot">the first pilot</a> with people who have neglect is in preparation. <a href="/docs/therapists">Guide for therapists</a>, <a href="/docs/measures">what the numbers mean</a>, <a href="/docs/safety">safety</a>.</p>
      </div>
      {printing && <SummarySheet name={name} sessions={ss} before={data.before} plan={plan} standing={standing} amount={amount} notes={data.notes} noticed={noticed} words={words} source={mode === "example" ? "a simulated player" : undefined} note={mode === "example" ? "Example: rounds by a simulated player, not a real person." : mode === "played" ? "Played in this browser, not sent to anyone." : data.copiedAt ? `Opened from a file on ${fmtDate(data.copiedAt, { day: "numeric", month: "long", year: "numeric" })}. Purna can’t tell whether anyone changed it.` : undefined} />}
    </>
  );
}

/** `from`: what there is to write about today, begun for them. `begin`: the one they asked for further up the page. */
function FamilyNotes({ notes, from, begin, example, onSend, onTakeBack }: { notes: Note[]; from: Starter[]; begin: { id: Starter["id"]; n: number } | null; example: boolean; onSend: (text: string) => Promise<void>; onTakeBack: (id: string) => Promise<void> }) {
  const [text, setText] = useState(""), [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null), [busy, setBusy] = useState(false);
  // What was typed by hand is never lost: a beginning goes after it, and takes the place of another beginning only.
  const put = (s: Starter) => { setMsg(null); setText((t) => (!t.trim() || from.some((x) => x.text === t) ? s.text : `${t.trimEnd()}\n\n${s.text}`.slice(0, 1000))); };
  useEffect(() => { const s = begin && from.find((x) => x.id === begin.id); if (s) put(s); }, [begin?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setMsg({ kind: "danger", text: "Write a note first." });
    setBusy(true);
    try { await onSend(text.trim()); setText(""); setMsg({ kind: "success", text: example ? "Example only, not sent. The family would see it on their page." : "Saved. The family will see it on their page." }); } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
    setBusy(false);
  };
  // Written for somebody else, or too quickly. Its words go back into the box, so nothing is lost by it.
  const last = notes.find((n) => n.mine), takeBack = async (n: Note) => {
    setBusy(true);
    try { await onTakeBack(n.id); setText((t) => (t.trim() ? t : n.text)); setMsg({ kind: "success", text: `Taken back. The family doesn’t see it any more.${text.trim() ? "" : " Its words are in the box, if you want to change them."}` }); } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
    setBusy(false);
  };
  return (
    <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-2">
      <form id="note-form" onSubmit={(e) => void send(e)} className="no-print flex flex-col gap-3">
        <Label htmlFor="note" className="text-[16px]">Add a note for the family</Label>
        {from.length > 0 && <div id="note-begin" role="group" aria-label="Begin from the rounds" className="flex flex-wrap gap-2">{from.map((s) => <Button key={s.id} type="button" variant="outline" aria-pressed={text === s.text} className="aria-pressed:border-foreground aria-pressed:bg-foreground/8" onClick={() => put(s)}>{s.label}</Button>)}</div>}
        <Textarea id="note" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} className="max-h-[420px] min-h-32 bg-background [field-sizing:content]" />
        <p className="m-0 text-[15px] text-muted-foreground tabular-nums">{text.length ? `${1000 - text.length} characters left. ` : ""}Read it through before you send it. Leave out anything they wouldn’t want on a screen at home, and write in a language they read: Purna doesn’t translate it.</p>
        {msg && <Alert variant={msg.kind}>{msg.text}</Alert>}
        <Button type="submit" size="lg" className="self-start" disabled={busy}>Save note</Button>
        {last && <Button id="note-back" type="button" variant="link" className="self-start px-0" disabled={busy} onClick={() => void takeBack(last)}>Take back my last note, from {fmtDate(last.createdAt, { day: "numeric", month: "long" })}</Button>}
      </form>
      <div id="notes-sent" className="flex flex-col">
        {notes.length ? notes.map((n) => <div key={n.id} className="note border-t-2 border-border py-4 text-[17px] leading-normal whitespace-pre-wrap first:border-t-0 first:pt-0"><span className="mb-1 block text-[15px] text-muted-foreground">{fmtDate(n.createdAt, { day: "numeric", month: "long", year: "numeric" })}{n.file && ", from the file"}</span>{n.text}</div>) : <p className="m-0 text-[17px] text-muted-foreground">No notes yet.</p>}
      </div>
    </div>
  );
}


/** Goes to a part of the page, for the eye and for a screen reader. */
function go(id: string): void {
  const el = document.getElementById(id);
  el?.scrollIntoView?.({ block: "start" });
  document.getElementById(`${id}-h`)?.focus({ preventScroll: true });
}

/** The part being read. */
function useHere(ids: string[]): string | null {
  const [here, setHere] = useState<string | null>(null), key = ids.join(" ");
  useEffect(() => {
    const els = key.split(" ").map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const read = () => { let at: string | null = null; for (const e of els) if (e.getBoundingClientRect().top < window.innerHeight * 0.38) at = e.id; if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && els.length && window.scrollY > 0) at = els[els.length - 1].id; setHere(at); };
    let raf = 0;
    const on = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; read(); }); };
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [key]);
  return here;
}

/** Prints only the one-page report: it's drawn just for printing, then taken away. "Save as PDF" in the print window makes the PDF. */
function usePrint(on: boolean, off: () => void): void {
  const done = useRef(off);
  done.current = off;
  useEffect(() => {
    if (!on) return;
    document.body.classList.add("printing-summary");
    const end = () => { document.body.classList.remove("printing-summary"); window.removeEventListener("afterprint", end); done.current(); };
    window.addEventListener("afterprint", end);
    // print() returns once its window closes; afterprint covers browsers where it returns early.
    const t = window.setTimeout(() => { window.print(); end(); }, 120);
    return () => { window.clearTimeout(t); window.removeEventListener("afterprint", end); document.body.classList.remove("printing-summary"); };
  }, [on]);
}

/** A quiet page for someone who can't be shown: still opening, or their link has stopped. */
export function Waiting({ name, children, onBack }: { name?: string; children: ReactNode; onBack?: () => void }) {
  return (
    <div className="flex flex-col items-start gap-5 px-4 pt-7 pb-20 sm:px-7 xl:px-10">
      {onBack && <Button variant="ghost" onClick={onBack} className="-ml-3"><ArrowLeft />Everyone</Button>}
      {name && <h1 id="who" tabIndex={-1} className="display m-0 text-[clamp(32px,3.2vw,44px)] outline-none">{name}</h1>}
      {children}
    </div>
  );
}
export type { Plan };

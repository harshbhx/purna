// The people whose links this therapist has opened. Beside the page on a computer, the first screen on a phone. Everything
// here is kept in this browser; the rounds behind each flower were fetched just now and are forgotten with the page.
import { Bell, CalendarX2, CircleAlert, CircleCheck, Clock3, EllipsisVertical, Link2, Link2Off, Moon, Sun, TrendingDown, UsersRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Flower } from "@/components/brand/flower";
import { Logo } from "@/components/purna/logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formOf, practiceOf } from "@/lib/checks";
import { callThem, daysBetween, keyIn, signalOf, type Person, type Signal } from "@/lib/clinic";
import { flowerOf } from "@/lib/flower";
import { fmtDate } from "@/lib/format";
import { applyTheme, useResolvedTheme } from "@/lib/theme";
import type { DoctorData } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BUD } from "./first-look";

/** Someone on the list, with what was just fetched for them, if it was. */
export interface Listed { person: Person; data?: DoctorData; /** Couldn't be reached just now. */ away?: boolean }
export const SIGNAL_ICON: Record<Signal["kind"], typeof Bell> = { stopped: Link2Off, dizzy: CircleAlert, less: TrendingDown, quiet: CalendarX2, ending: Clock3, new: Bell, tired: CircleAlert, start: Clock3, all: CircleCheck, last: CircleCheck };

/** "Yesterday", "3 days ago", or the date. */
function when(iso: string): string {
  const d = daysBetween(iso, Date.now());
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : fmtDate(iso);
}

function Row({ who, on, big, onOpen, onEdit }: { who: Listed; on: boolean; big: boolean; onOpen: () => void; onEdit: () => void }) {
  const { person: p, data, away } = who, s = data?.sessions[0], name = callThem(p), signal = s || p.stopped ? signalOf(data?.sessions ?? [], p) : null, Icon = signal ? SIGNAL_ICON[signal.kind] : Clock3;
  return (
    <li className={cn("cp-row", on && "cp-on")}>
      <button type="button" className="cp-open" aria-current={on || undefined} onClick={onOpen}>
        <span className={cn("shrink-0", big ? "size-15" : "size-12", !s && "opacity-60")}><Flower petals={s ? flowerOf(s) : BUD} ground="page" /></span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate font-semibold", big ? "text-[20px]" : "text-[17.5px]")}>{name}</span>
          <span className="block text-[15px] leading-snug text-muted-foreground">{s ? `${when(s.startedAt)}, ${formOf(s) ? "a check" : `round ${practiceOf(data!.sessions).length}`}` : p.stopped ? "The family can let it work again" : away ? "Couldn’t be reached just now" : data ? "No rounds yet" : "Opening…"}</span>
          {signal && <span className={cn("cp-signal", signal.look && "cp-look")}><Icon aria-hidden="true" />{signal.text}</span>}
        </span>
      </button>
      <button type="button" className="cp-more" aria-label={`Rename or remove ${name}`} onClick={onEdit}><EllipsisVertical aria-hidden="true" className="size-5" /></button>
    </li>
  );
}

export function PeopleList({ people, at, big = false, onOpen, onEdit }: { people: Listed[]; at: string | null; big?: boolean; onOpen: (id: string) => void; onEdit: (id: string) => void }) {
  return <ul className="people m-0 flex list-none flex-col gap-1 p-0">{people.map((w) => <Row key={w.person.id} who={w} on={w.person.id === at} big={big} onOpen={() => onOpen(w.person.id)} onEdit={() => onEdit(w.person.id)} />)}</ul>;
}

/** Opens a link that was sent some other way than by clicking on it. */
export function OpenLink({ onOpen, id = "paste-link", focus = false }: { onOpen: (key: string) => void; id?: string; focus?: boolean }) {
  const [text, setText] = useState(""), [wrong, setWrong] = useState(false);
  const go = (e: FormEvent) => { e.preventDefault(); const key = keyIn(text); setWrong(!key); if (key) { setText(""); onOpen(key); } };
  return (
    <form onSubmit={go} className="flex flex-col gap-2.5">
      <Label htmlFor={id}>The link the family sent you</Label>
      <div className="flex flex-wrap gap-2.5"><Input id={id} value={text} autoFocus={focus} autoComplete="off" spellCheck={false} aria-invalid={wrong || undefined} aria-describedby={wrong ? `${id}-wrong` : undefined} placeholder={`${typeof location === "undefined" ? "" : location.host}/doctor#t=…`} onChange={(e) => { setText(e.target.value); setWrong(false); }} className="min-w-0 flex-[1_1_16rem]" /><Button type="submit" className="h-[54px] px-7">Open</Button></div>
      {wrong && <p id={`${id}-wrong`} role="alert" className="m-0 text-[16px] font-semibold text-danger">That isn’t a therapist’s link. It ends in “#t=” and a long run of letters and numbers.</p>}
    </form>
  );
}

function ThemeSwitch() {
  const dark = useResolvedTheme() === "dark";
  return <Button variant="ghost" size="icon" aria-label={dark ? "Light colours" : "Dark colours"} onClick={() => applyTheme(dark ? "light" : "dark")}>{dark ? <Sun /> : <Moon />}</Button>;
}

/** The list beside the page. */
export function Rail({ people, at, example, onOpen, onAll, onEdit, onAdd, onForgetAll }: { people: Listed[]; at: string | null; example: boolean; onOpen: (id: string) => void; /** Everyone at a glance. */ onAll: () => void; onEdit: (id: string) => void; onAdd: () => void; onForgetAll: () => void }) {
  return (
    <aside aria-label="People" className="no-print cp-rail">
      <div className="flex items-center justify-between gap-3 pr-1 pl-2.5"><a href="/for-therapists" aria-label="Purna, for therapists" className="rounded-lg no-underline"><Logo className="h-8" /></a><ThemeSwitch /></div>
      <h2 className="m-0 mt-7 mb-2 flex items-baseline justify-between px-2.5 font-sans text-[16px] font-semibold tracking-normal">{example ? "Example clinic" : "Your people"}<span className="font-normal text-muted-foreground tabular-nums">{people.length}</span></h2>
      {people.length > 1 && <button type="button" aria-current={!at || undefined} onClick={onAll} className="cp-all"><UsersRound aria-hidden="true" />Everyone at a glance</button>}
      <PeopleList people={people} at={at} onOpen={onOpen} onEdit={onEdit} />
      {!example && <Button variant="outline" className="mx-2.5 mt-4 self-start" onClick={onAdd}><Link2 />Open a link</Button>}
      <div className="mt-auto px-2.5 pt-10 text-[15px] leading-normal text-muted-foreground">
        {example ? <p className="m-0">Four simulated players, not real people. <a href="/pilot">The first pilot</a> is in preparation.</p> : <Kept onForgetAll={onForgetAll} />}
      </div>
    </aside>
  );
}

/** What this list is, and the way out of it. */
export function Kept({ onForgetAll }: { onForgetAll: () => void }) {
  return <><p className="m-0">Links and names are kept in this browser only. Rounds are fetched when you open this page, and never kept.</p><Button variant="link" className="mt-1 h-auto min-h-9 px-0 text-left text-[15px] whitespace-normal" onClick={onForgetAll}>Forget everyone on this device</Button></>;
}

export function AddDialog({ open, onClose, onOpen }: { open: boolean; onClose: () => void; onOpen: (key: string) => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Open a link</DialogTitle><DialogDescription>A family makes one on their own page. They choose how long it works, and can stop it at any time.</DialogDescription></DialogHeader><OpenLink focus onOpen={(k) => { onClose(); onOpen(k); }} /></DialogContent>
    </Dialog>
  );
}

/** Rename someone for yourself, or take them off the list. */
export function EditDialog({ person, example, onClose, onRename, onForget }: { person: Person | null; example: boolean; onClose: () => void; onRename: (id: string, label: string) => void; onForget: (id: string) => void }) {
  return (
    <Dialog open={!!person} onOpenChange={(o) => !o && onClose()}>
      {person && <DialogContent aria-describedby={undefined}><Edit key={person.id} person={person} example={example} onClose={onClose} onRename={onRename} onForget={onForget} /></DialogContent>}
    </Dialog>
  );
}
function Edit({ person: p, example, onClose, onRename, onForget }: { person: Person; example: boolean; onClose: () => void; onRename: (id: string, label: string) => void; onForget: (id: string) => void }) {
  const [label, setLabel] = useState(p.label ?? "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onRename(p.id, label.trim()); onClose(); }} className="flex flex-col gap-5">
      <DialogHeader><DialogTitle>{callThem(p)}</DialogTitle></DialogHeader>
      <div className="flex flex-col gap-2.5"><Label htmlFor="own-name">What you call them</Label><Input id="own-name" value={label} maxLength={60} placeholder={p.name} autoComplete="off" onChange={(e) => setLabel(e.target.value)} /><p className="m-0 text-[16px] text-muted-foreground">Only you see it, only in this browser. The family’s own name for them is {p.name}.</p></div>
      {example && <Alert>An example: changes here last until you close the page.</Alert>}
      <DialogFooter className="sm:justify-between"><Button type="button" variant="destructive-outline" onClick={() => { onForget(p.id); onClose(); }}>Remove from this list</Button><Button type="submit">Save</Button></DialogFooter>
      <p className="m-0 text-[16px] text-muted-foreground">Removing them deletes nothing the family has. Their link still works if you open it again.</p>
    </form>
  );
}

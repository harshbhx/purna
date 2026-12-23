// What you saw, as an email of your own: tick how each task went, write down their words, and it opens in your mail app with
// all of it written in. Nothing is sent from the page and nothing is kept. Where there's no mail app, the same words can be
// copied.
import { useState } from "react";
import { CopyText } from "@/components/brand/look";
import { H2 } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT } from "@/lib/facts";
import { FELT, TASKS, WENT, type Went } from "./kit";
import "./testers.css";

export const DEVICES = ["Phone", "Tablet", "Laptop"], AGES = ["Sixties", "Seventies", "Eighties or beyond"];
export interface Seen { device?: string; age?: string; went: Record<string, Went | undefined>; felt: string[]; words: string; first: string }
export const NOTHING: Seen = { went: {}, felt: [], words: "", first: "" };
export const SUBJECT = "Purna: twenty minutes with someone over sixty";

/** The email. What wasn't filled in stays out, except the two things to write: whoever opens it empty sees what to say. */
export function seenWords(v: Seen): string {
  const who = [v.age && `Someone in their ${v.age.toLowerCase()}`, v.device && `${v.age ? "on" : "On"} a ${v.device.toLowerCase()}`].filter(Boolean).join(", ");
  const tasks = TASKS.flatMap((x, i) => { const w = WENT.find((o) => o.id === v.went[x.id]); return w ? [`${i + 1}. ${x.did}: ${w.word.toLowerCase()}`] : []; });
  return [
    who && `${who}.`,
    tasks.join("\n"),
    v.felt.length > 0 && `Felt: ${v.felt.join(", ").toLowerCase()}.`,
    `Their words, and where they stopped:\n${v.words.trim()}`,
    `The one thing I’d change first:\n${v.first.trim()}`,
  ].filter(Boolean).join("\n\n");
}
export const seenMail = (v: Seen) => `mailto:${CONTACT}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(seenWords(v).replace(/\n/g, "\r\n"))}`;

const Pick = ({ name, label, options, value, onPick }: { name: string; label: string; options: readonly string[]; value?: string; onPick: (v: string) => void }) => (
  <fieldset className="m-0 border-0 p-0">
    <legend className="p-0 text-[18px] font-semibold">{label}</legend>
    <div className="tr-pick mt-3 flex flex-wrap gap-2">{options.map((o) => <label key={o}><input type="radio" name={name} checked={value === o} onChange={() => onPick(o)} /><span>{o}</span></label>)}</div>
  </fieldset>
);

export function Tell() {
  const [v, setV] = useState<Seen>(NOTHING), set = (x: Partial<Seen>) => setV((o) => ({ ...o, ...x }));
  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[1.15fr_1fr]">
        <H2 id="tell-h" className="text-[clamp(42px,6vw,84px)]">Tell us what you saw</H2>
        <p className="m-0 max-w-[46ch] text-[20px] leading-[1.5] text-pretty">Fill in what you like. It opens as an email of your own, with all of this written in, and you press send. Nothing is sent from this page.</p>
      </div>
      <div className="mt-11 grid gap-x-16 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <div className="flex flex-wrap gap-x-12 gap-y-6">
            <Pick name="seen-device" label="They used a" options={DEVICES} value={v.device} onPick={(device) => set({ device })} />
            <Pick name="seen-age" label="They’re in their" options={AGES} value={v.age} onPick={(age) => set({ age })} />
          </div>
          <div className="mt-9">
            {TASKS.map((x, i) => (
              <fieldset key={x.id} className="m-0 grid gap-x-6 gap-y-2.5 border-0 border-t-2 border-t-[#2a1140]/22 p-0 py-3.5 sm:grid-cols-[1fr_1.5fr] sm:items-center">
                <legend className="sr-only">{x.did}</legend>
                <p aria-hidden="true" className="m-0 flex gap-3 text-[18px] leading-snug font-semibold"><span className="display w-4 shrink-0 text-[21px]">{i + 1}</span>{x.did}</p>
                <div className="tr-went">{WENT.map((w) => <label key={w.id}><input type="radio" name={`seen-${x.id}`} checked={v.went[x.id] === w.id} onChange={() => set({ went: { ...v.went, [x.id]: w.id } })} /><span>{w.word}</span></label>)}</div>
              </fieldset>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-7">
          <fieldset className="m-0 border-0 p-0">
            <legend className="p-0 text-[18px] font-semibold">Did anything feel bad?</legend>
            <div className="tr-pick mt-3 flex flex-wrap gap-2">{FELT.map((f) => <label key={f}><input type="checkbox" checked={v.felt.includes(f)} onChange={(e) => set({ felt: FELT.filter((o) => (o === f ? e.target.checked : v.felt.includes(o))) })} /><span>{f}</span></label>)}</div>
          </fieldset>
          <div className="flex flex-col gap-2.5">
            <Label htmlFor="seen-words" className="text-[18px]">Their words, and where they stopped</Label>
            <Textarea id="seen-words" maxLength={900} value={v.words} onChange={(e) => set({ words: e.target.value })} aria-describedby="seen-no" className="min-h-36 text-[18px]" />
            <p id="seen-no" className="m-0 text-[17px] leading-snug">No names, please, and nothing about their health.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <Label htmlFor="seen-first" className="text-[18px]">The one thing you’d change first</Label>
            <Textarea id="seen-first" maxLength={400} value={v.first} onChange={(e) => set({ first: e.target.value })} className="min-h-24 text-[18px]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="xl"><a href={seenMail(v)}>Write the email</a></Button>
              <CopyText text={seenWords(v)} className="min-h-[62px] px-7 text-[18px]">Copy the words</CopyText>
            </div>
            <p className="m-0 mt-4 max-w-[46ch] text-[17px] leading-snug">No mail app here? Copy the words and send them to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. A photo of the sheet is fine too.</p>
          </div>
        </div>
      </div>
    </>
  );
}

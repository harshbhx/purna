// The next round, or every round. Purna suggests each one by a simple rule; a therapist can set it instead, for the next round or for
// all of them until they change it, or ask for a check, and sees what the person will meet. The family can still play another.
import { Check } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { chippedPath } from "@/components/purna/replay";
import { bellsPlaced } from "@/lib/findings";
import { fmtDate } from "@/lib/format";
import { BELL_WORDS, CUE_WORDS, patientSide } from "@/lib/session";
import { dizzyBy } from "@/lib/standing";
import type { Plan, SessionJson, Standing } from "@/lib/types";
import { checkItems } from "../../../../../Assets/Scripts/Core/Check";
import { generateLayout } from "../../../../../Assets/Scripts/Core/Layout";
import { briefOf, chooseNext, HINT_DELAYS, nextCheck, PRESET_CHOICES, suggestNext } from "../../../../../Assets/Scripts/Core/Next";
import { NEAR_FIELD, PRESETS, type CheckForm } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { Choice } from "./parts";

export type PlanForm = Required<Omit<Plan, "setAt" | "eased">>;
export const LEVEL: Record<Plan["preset"], string> = { easy: "Easy", standard: "Standard", hard: "Hard", dense: "Dense", challenge: "Challenge" };
const WORD = { L: "left", R: "right" };

/** What's been set, as the form starts with it. */
export const formOf = (p: Plan): PlanForm => ({ preset: p.preset, hintDelayS: p.hintDelayS, side: p.side === "R" ? "R" : "L", cueMode: p.cueMode ?? "both", adaptiveDelay: p.adaptiveDelay !== false, bellVolume: p.bellVolume ?? "normal", feedback: p.feedback ?? "replay", check: p.check === true, follow: p.follow === true, stands: p.stands === true });

/** A plan in a few words, for the messages on this page. */
export const planWords = (f: PlanForm) => f.check ? `a check, ${WORD[f.side]} side${f.feedback === "simple" ? ", one plain line at the end" : ""}` : `${f.follow ? "something to follow first, then " : ""}${LEVEL[f.preset]}, ${CUE_WORDS[f.cueMode].toLowerCase()}${f.cueMode !== "light" && f.bellVolume !== "normal" ? ` (${f.bellVolume} bell)` : ""}, hint after ${f.hintDelayS} s${f.adaptiveDelay ? " adapting to their pace" : ""}, ${WORD[f.side]} side${f.feedback === "simple" ? ", one plain line at the end" : ""}`;

/** What the person will meet, in one or two sentences. */
export function willMeet(f: PlanForm): string {
  const end = `It ends with ${f.feedback === "simple" ? "one plain line about what they found" : "their search drawn back on the table"}.`;
  if (f.check) return `The same kind of table every time: 20 whole ones among 20 broken ones, on one of four fixed tables taken in turn. No bell, no light and no countdown. They press Done when they think they’ve found them all. ${end}`;
  const n = PRESETS[f.preset].near, side = WORD[f.side], bell = { soft: "a soft bell", normal: "a bell", loud: "a loud bell" }[f.bellVolume];
  const hint = f.cueMode === "sound" ? `${bell} rings from the ${side}` : f.cueMode === "light" ? `light comes from the ${side} end of the table` : `${bell} rings from the ${side} and light comes from that end of the table`;
  return `${f.follow ? `First, in a browser, about two and a half minutes of things that float to the ${side}: one glows, they follow it and touch it. Then ` : ""}${n} whole ones among ${n} broken ones. After ${f.hintDelayS} seconds with nothing found, ${hint}${f.adaptiveDelay ? "; from then on the wait follows their own pace" : ""}. ${end}`;
}

/** The table they'll meet: a real layout for that level and where the hint comes from, or the check's own table. */
function Preview({ f, form }: { f: PlanForm; form: CheckForm }) {
  const p = PRESETS[f.check ? "dense" : f.preset], items = useMemo(() => (f.check ? checkItems(form, f.side) : generateLayout(NEAR_FIELD, p.near, p.near, 12, p.nearSizeCm, p.nearGapCm)), [p, f.check, f.side, form]), right = f.side === "R", loud = { soft: 1, normal: 2, loud: 3 }[f.bellVolume];
  return (
    <svg viewBox="-36 -23.5 72 47" role="img" aria-label={`The table seen from above: ${p.near} whole and ${p.near} broken, ${f.check ? "with no hints" : `with the hint coming from the ${WORD[f.side]}`}.`} className="block h-auto w-full">
      <defs><linearGradient id="cn-beam" x1={right ? 1 : 0} x2={right ? 0 : 1} y1="0" y2="0"><stop offset="0" stopColor="#ffb11a" stopOpacity=".95" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></linearGradient></defs>
      <rect x="-36" y="-23.5" width="72" height="47" rx="2.6" className="ct-top" />
      {!f.check && f.cueMode !== "sound" && <rect x={right ? 14 : -36} y="-23.5" width="22" height="47" rx="2.6" fill="url(#cn-beam)" />}
      <line x1="0" x2="0" y1="-23.5" y2="23.5" className="ct-middle" />
      {items.map((i) => (i.kind === "whole" ? <circle key={i.id} cx={i.x} cy={i.u} r={p.nearSizeCm * 0.34} className="cn-whole" /> : <path key={i.id} d={chippedPath(i.x, i.u, p.nearSizeCm * 0.31, i.chip)} className="cn-broken" />))}
      {!f.check && f.cueMode !== "light" && <g transform={`translate(${right ? 31.5 : -31.5} 0)`} className="cn-bell"><circle r="3.6" /><path d="M0,-1.9 C1.35,-1.9 1.8,-0.9 1.8,0.1 C1.8,0.8 2,1.1 2.3,1.5 H-2.3 C-2,1.1 -1.8,0.8 -1.8,0.1 C-1.8,-0.9 -1.35,-1.9 0,-1.9 Z" />{Array.from({ length: loud }, (_, i) => <path key={i} d={`M${(right ? -1 : 1) * (5 + i * 1.7)},${-2 - i * 0.7} q${(right ? -1 : 1) * (1.2 + i * 0.2)},${2 + i * 0.7} 0,${4 + i * 1.4}`} className="cn-wave" />)}</g>}
    </svg>
  );
}

/** Purna's rule for the next round (Core/Next.ts), in the order it's read. */
const RULES: ["first" | "dizzy" | "tired" | "up" | "down" | "same", string][] = [
  ["first", "The first round: Standard, with a hint after 6 s."],
  ["dizzy", "Felt dizzy last time: rest first, then Easy."], ["tired", "Felt tired last time: the same again."], ["up", "Everything found without a hint, twice in a row: a step harder."],
  ["down", "Less than half found on the side they miss, with 2 hints or more: a step easier."], ["same", "Otherwise: the same again."],
];

/** What has been set, in one line: "Set on 3 Dec, for every round: Easy, hint after 4 s." Never by whom: a family can have given two
 *  therapists a link, or the same one a new link, and this page can't tell. */
const setWords = (p: Plan) => chooseNext([], p).reason.replace("Set by your therapist", "Set").replace(/:/, p.stands ? ", for every round:" : ":");
/** Why the one that stands isn't followed just now, and when it will be. */
function restWords(s: Standing, plan: Plan | null, sessions: SessionJson[]): string {
  const mine = `${LEVEL[s.preset]}, hint after ${s.hintDelayS} s`, dizzy = dizzyBy(sessions);
  if (s.aside) return `For every round it was set to ${mine}. That has stepped aside, because ${dizzy ? `the ${dizzy.was === "round" ? "" : "warm-up before the "}round on ${fmtDate(dizzy.s.startedAt)}` : "a round"} made them dizzy. It’s back once you’ve set it again.`;
  return plan?.eased ? `For every round it’s set to ${mine}. Something in the last 24 hours felt tired or dizzy, so for a day it’s never harder than what Purna itself would give. After that it’s back to what was set.` : "";
}

export function NextRound({ sessions, plan, standing = null, example, ask = 0, onSave, onClear }: {
  /** Newest first. */ sessions: SessionJson[]; /** What comes next, if it was chosen. */ plan: Plan | null; /** What was chosen for every round. */ standing?: Standing | null; example: boolean; /** Goes up when "Ask for a check next" is pressed further up the page: opens the form on a check. */ ask?: number; /** Throws with a plain message when it can't be saved. */ onSave: (f: PlanForm) => Promise<void>; /** Takes back the one that stands, or the one for the next round. */ onClear: (stands: boolean) => Promise<void>;
}) {
  const [choosing, setChoosing] = useState(false), [draft, setDraft] = useState<PlanForm | null>(null), [msg, setMsg] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const briefs = useMemo(() => sessions.map(briefOf), [sessions]), suggested = suggestNext(briefs), check = sessions.find((s) => s.soundCheck), once = plan && !plan.stands ? plan : null;
  const applied = !briefs.length ? "first" : briefs[0]?.comfort === "dizzy" ? "dizzy" : briefs[0]?.comfort === "tired" ? "tired" : suggested.change === "harder" ? "up" : suggested.change === "easier" ? "down" : "same";
  const have = once ?? standing, f: PlanForm = draft ?? (have ? formOf(have)
    : { preset: suggested.preset, hintDelayS: suggested.hintDelayS, side: patientSide(sessions), cueMode: check?.soundCheck?.suggested ?? "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, follow: !!sessions[0]?.settings.drift, stands: false });
  /** What's already set for as many rounds as the form is on. A check is for one. */
  const every = f.stands && !f.check, there = every ? standing : once;
  const set = (x: Partial<PlanForm>) => { setDraft({ ...f, ...x }); setMsg(null); };
  /** The next round, or every round: whichever has been set already comes as it was set. */
  const turn = (stands: boolean) => { const was = stands ? standing : once; set({ ...(was && formOf(was)), stands }); };
  useEffect(() => { if (ask) { setChoosing(true); set({ check: true }); } }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const which = every ? "Every round" : "The next round", after = every ? `, until you change it.${once ? " The one set for their next round comes first." : ""}` : ".";
    try { await onSave({ ...f, stands: every }); setDraft(every && once ? { ...f } : null); setMsg({ kind: "success", text: example ? `Example only, not saved. ${which} would be ${planWords(f)}${after}` : `Saved. ${which} will be ${planWords(f)}${after}` }); } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  };
  const clear = async () => {
    const left = every ? once : standing;
    try { await onClear(every); setDraft(null); setChoosing(false); setMsg({ kind: "success", text: !left ? "Cleared. Purna will suggest the next round itself." : every ? "Cleared. After the next round, Purna will suggest them itself." : "Cleared. What was set for every round comes next." }); } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  };
  const open = choosing || !!have || !!msg, rest = standing && restWords(standing, plan, sessions);
  return (
    <div className="on-petal rounded-[28px] p-5 sm:p-8">
      <div className="grid gap-x-10 gap-y-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
        <div className="min-w-0">
          <p id="next-step" className="m-0 text-[19px] leading-snug font-semibold">{plan ? (plan.eased ? `${standing?.aside ? "For now" : "Easier for a day"}: ${LEVEL[plan.preset]}, hint after ${plan.hintDelayS} s.` : `${setWords(plan)}${briefs[0]?.comfort === "dizzy" ? " Felt dizzy last time: rest first." : ""}`) : `Purna suggests: ${suggested.reason}`}</p>
          <p id="next-more" className="m-0 mt-1.5 max-w-[60ch] text-[16px]">{once ? "It’s waiting for their next round. The family can still play the usual one." : rest || (plan ? "It stays until you change it, or the family stops your link. They can still play the usual one on a day that calls for it." : "Leave it to Purna, or set it yourself: for their next round, or for every round.")}</p>
          {once && standing && <p id="then-step" className="m-0 mt-4 max-w-[60ch] text-[16px]">{rest ? rest : <><b className="font-semibold">After that,</b> {setWords(standing).replace(/^S/, "s")}</>}</p>}
          {!open && (
            <>
              <Button id="plan-open" size="lg" className="mt-5" onClick={() => setChoosing(true)}>Choose it yourself</Button>
              <h3 className="m-0 mt-8 font-sans text-[17px] font-semibold tracking-normal">How Purna chooses</h3>
              <ul id="how-chosen" className="m-0 mt-2 flex max-w-[60ch] list-none flex-col p-0 text-[16px]">
                {RULES.filter(([id]) => id !== "first" || applied === "first").map(([id, words]) => <li key={id} className="flex items-start gap-3 border-t border-petal-line py-2 first:border-t-0"><span aria-hidden="true" className={applied === id ? "mt-[3px] grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground" : "mt-[3px] size-5 shrink-0 rounded-full border-2 border-foreground/35"}>{applied === id && <Check strokeWidth={3.2} className="size-3" />}</span><span className={applied === id ? "font-semibold" : undefined}>{words}{applied === id && <span className="sr-only"> (this time)</span>}</span></li>)}
              </ul>
            </>
          )}
          {open && (
            <form id="plan-form" onSubmit={(e) => void save(e)} className="mt-6 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <Choice name="plan-kind" legend="What they’ll do" value={f.check ? "check" : "practice"} options={[["practice", "Practice"], ["check", "A check"]]} onChange={(k) => set({ check: k === "check" })} />
                {f.check && <p className="m-0 max-w-[60ch] text-[15.5px]">For comparing one with the last, so it’s always for one round. It never changes the level of their practice. Nobody knows yet how much a check moves by chance, so read a small change with care.</p>}
              </div>
              {!f.check && <div id="plan-for" className="flex flex-col gap-2">
                <Choice name="plan-for" legend="For which rounds" value={f.stands ? "every" : "next"} options={[["next", "Their next round"], ["every", "Every round, until I change it"]]} onChange={(x) => turn(x === "every")} />
                {f.stands && <p className="m-0 max-w-[60ch] text-[15.5px]">Then Purna’s own rule doesn’t change the level any more. If a round makes them dizzy, your choice steps aside until you’ve set it again. For a day after Tired or Dizzy, it’s never harder than what Purna itself would give.</p>}
              </div>}
              {!f.check && <div className="flex flex-col gap-2">
                <Choice name="plan-preset" legend="Level" value={f.preset} options={PRESET_CHOICES.map((p) => [p, LEVEL[p]])} onChange={(p) => set({ preset: p, hintDelayS: p === "challenge" ? 10 : f.hintDelayS })} />
                {(f.preset === "dense" || f.preset === "challenge") && <p className="m-0 max-w-[60ch] text-[15.5px]">{f.preset === "dense" ? "20 smaller ones of each kind, for a finer Centre of Cancellation." : "The Dense table, with a hint only after 10 s or more. For someone who finds everything on Hard."}</p>}
              </div>}
              <Choice name="plan-side" legend="Side to practise" value={f.side} options={[["L", "Left"], ["R", "Right"]]} onChange={(side) => set({ side })} />
              {!f.check && <label className="flex max-w-[60ch] items-start gap-3.5 text-[16px] leading-normal"><input id="plan-follow" type="checkbox" className="switch mt-0.5" checked={f.follow} onChange={(e) => set({ follow: e.target.checked })} /><span><b className="font-semibold">Start with something to follow.</b> In a browser, before the first round of a sitting, things float to the {WORD[f.side]} for about two and a half minutes. It stays on until you or the family switch it off, and it switches itself off if they feel dizzy. Following the wrong way may make neglect worse, so look at the side above once more. Small studies used wide screens. Nobody knows yet whether it helps with Purna. A search right after it may go differently, so compare such rounds with care; a check never starts with it.</span></label>}
              {!f.check && <div className="flex flex-col gap-2">
                <Choice name="plan-cue" legend="Hint given by" value={f.cueMode} options={[["both", CUE_WORDS.both], ["sound", CUE_WORDS.sound], ["light", CUE_WORDS.light]]} onChange={(cueMode) => set({ cueMode })} />
                <p className="m-0 max-w-[60ch] text-[15.5px]">Neglect can affect hearing too, and then a bell may point the wrong way. {check?.soundCheck ? `In the last sound check they ${bellsPlaced(check.soundCheck)}. It suggests ${CUE_WORDS[check.soundCheck.suggested].toLowerCase()}.` : "The sound check in Settings suggests which to use."}</p>
              </div>}
              {!f.check && f.cueMode !== "light" && <div id="plan-bell"><Choice name="plan-bell" legend="Bell loudness" value={f.bellVolume} options={[["soft", BELL_WORDS.soft], ["normal", BELL_WORDS.normal], ["loud", BELL_WORDS.loud]]} onChange={(bellVolume) => set({ bellVolume })} /></div>}
              {!f.check && <div className="flex flex-col gap-3">
                <Choice name="plan-delay" legend="Wait before a hint" value={f.hintDelayS} options={HINT_DELAYS.map((d) => [d, `${d} s`])} off={(d) => f.preset === "challenge" && d < 10} onChange={(hintDelayS) => set({ hintDelayS })} />
                <label className="flex max-w-[60ch] items-start gap-3.5 text-[16px] leading-normal"><input id="plan-adaptive" type="checkbox" className="switch mt-0.5" checked={f.adaptiveDelay} onChange={(e) => set({ adaptiveDelay: e.target.checked })} /><span><b className="font-semibold">Follow their pace.</b> The wait starts there, then moves with how quickly they find things on their own, between half and double.</span></label>
              </div>}
              <div id="plan-feedback" className="flex flex-col gap-2">
                <Choice name="plan-feedback" legend="At the end, they see" value={f.feedback} options={[["replay", "Their search"], ["simple", "One plain line"]]} onChange={(feedback) => set({ feedback })} />
                <p className="m-0 max-w-[60ch] text-[15.5px]">With severe neglect, the {WORD[f.side]} of the picture may be missed too. You get every number either way.</p>
              </div>
              {msg && <Alert variant={msg.kind}>{msg.kind === "success" && <Check aria-hidden="true" />}{msg.text}</Alert>}
              <div className="flex flex-wrap gap-2.5"><Button type="submit" size="lg">{every ? (standing?.aside ? "Set it again" : standing ? "Update every round" : "Set every round") : once ? "Update the next round" : "Set the next round"}</Button>{there && <Button type="button" size="lg" variant="outline" onClick={() => void clear()}>Clear</Button>}</div>
            </form>
          )}
        </div>
        <figure className="m-0 self-start xl:sticky xl:top-36">
          <Preview f={f} form={nextCheck(briefs)} />
          <figcaption id="will-meet" aria-live="polite" className="mt-4 text-[17px] leading-normal"><b className="font-semibold">What they’ll meet.</b> {willMeet(f)}</figcaption>
        </figure>
      </div>
    </div>
  );
}

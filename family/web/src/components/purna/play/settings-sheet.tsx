// Everything a therapist may want to change about a round, in one place and out of the way. In English, like the
// therapist's page. Each change is kept on this device as soon as it's made.
import { Ear, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import type { XrMode } from "@/components/purna/xr";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { OBJECTS, sideWord } from "@/lib/objects";
import { USUAL, type PlaySettings } from "@/lib/play-settings";
import { BELL_WORDS, CUE_WORDS } from "@/lib/session";
import { cn } from "@/lib/utils";
import { DWELL_S } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { FollowSwitch } from "@/components/purna/follow/follow-switch";
import { Things } from "./table-dock";
import { soundCheckWords, type SoundCheckResult } from "../../../../../../Assets/Scripts/Core/SoundCheck";

type Key = keyof PlaySettings;
interface Props {
  open: boolean; onOpenChange: (open: boolean) => void;
  value: PlaySettings; onChange: (patch: Partial<PlaySettings>) => void;
  /** Whether this device can draw the live table. */
  live?: boolean;
  onCheck?: () => void; checked?: SoundCheckResult | null;
  /** Makes the next round a check (Core/Check.ts): the fixed table, not the sound check above. */
  onFixed?: () => void;
  /** On /xr: what's around the table, and only the settings a headset has a use for. */
  headset?: { both: boolean; room: XrMode; onRoom: (m: XrMode) => void };
  /** The next round is one the therapist chose. */
  chosen: boolean | "every";
}

export function SettingsSheet({ open, onOpenChange, value, onChange, live = false, onCheck, checked, onFixed, chosen, headset }: Props) {
  const ob = OBJECTS[value.theme], sw = sideWord(value.side), other = value.side === "R" ? "left" : "right";
  function Pick<K extends Key>({ k, title, help, options }: { k: K; title: string; help?: ReactNode; options: [PlaySettings[K], string][] }) {
    return (
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1.5 text-[16px] font-semibold">{title}</legend>
        {help && <p className="m-0 mb-0.5 text-[16px] leading-normal text-muted-foreground">{help}</p>}
        <div className="seg seg-big">
          {options.map(([v, word]) => (
            <label key={String(v)}><input type="radio" name={`play-${k}`} value={String(v)} checked={value[k] === v} onChange={() => onChange({ [k]: v } as Partial<PlaySettings>)} /><span>{word}</span></label>
          ))}
        </div>
      </fieldset>
    );
  }
  function Tick({ k, id, title, children }: { k: Key; id: string; title: string; children: ReactNode }) {
    return (
      <label className="flex items-start gap-3 text-[16px] leading-normal">
        <input id={id} type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" checked={value[k] as boolean} onChange={(e) => onChange({ [k]: e.target.checked } as Partial<PlaySettings>)} />
        <span><span className="font-semibold">{title}</span> <span className="text-muted-foreground">{children}</span></span>
      </label>
    );
  }
  const usual = (Object.keys(USUAL) as Key[]).every((k) => k === "practice" || value[k] === USUAL[k]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent id="settings" lang="en" className="top-0 right-0 left-auto h-dvh max-h-none w-full max-w-[600px] scroll-pb-24 translate-x-0 translate-y-0 gap-0 rounded-none border-0 p-0 sm:p-0 data-[state=open]:animate-[fade-in_160ms_ease-out]">
        <div className="flex flex-col gap-1 border-b border-border px-5 pt-5 pb-4 pr-16 sm:px-8 sm:pt-7">
          <DialogTitle className="text-[26px] leading-tight">Settings</DialogTitle>
          <DialogDescription className="text-[16px]">For a therapist or family member. The usual settings suit a first round, so there’s nothing you have to change. They stay on this device.</DialogDescription>
        </div>
        <div className="flex flex-col gap-8 px-5 py-7 sm:px-8">
          {chosen && <Alert id="settings-chosen" variant="success">{chosen === "every" ? "The therapist has chosen every round, with its own level, side and hints, until they change it. What you set here about those waits until then." : "The next round is one chosen by the therapist, with its own level, side and hints. What you set here is for the rounds after it."}</Alert>}
          {headset?.both && (
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-1.5 text-[16px] font-semibold">Around the table</legend>
              <div className="seg seg-big">
                {([["immersive-ar", "Your own room"], ["immersive-vr", "A virtual room"]] as [XrMode, string][]).map(([m, word]) => (
                  <label key={m}><input type="radio" name="xr-room" value={m} checked={headset.room === m} onChange={() => headset.onRoom(m)} /><span>{word}</span></label>
                ))}
              </div>
            </fieldset>
          )}
          {/* What anyone may want comes first: what stands there, bigger, read out, and the bell. What only a therapist would
              look for comes last. */}
          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="mb-3 text-[16px] font-semibold">On the table</legend>
            <Things named name="play-theme" value={value.theme} onChange={(theme) => onChange({ theme })} />
          </fieldset>
          <Tick k="large" id="opt-large" title="Large and clear.">Bigger {ob.many} and bigger words, more contrast and a louder bell, for people who also see less well.</Tick>
          <Tick k="aloud" id="opt-aloud" title="Read the words aloud.">For anyone who finds reading hard after a stroke. The voice says what to do and what was found, never where to look.</Tick>
          {value.cueMode !== "light" && Pick({ k: "bellVolume", title: "Bell", options: [["soft", BELL_WORDS.soft], ["normal", BELL_WORDS.normal], ["loud", BELL_WORDS.loud]] })}
          <div className="flex flex-col gap-6 border-t border-border pt-7">
            <h3 className="m-0 text-[20px]">The round</h3>
            {Pick({ k: "side", title: "Which side gets missed?", help: "Left after a stroke on the right side of the brain, which is more common; right after a stroke on the left side. Hints come from this side.", options: [["L", "Left"], ["R", "Right"]] })}
            {Pick({ k: "level", title: "How much to find", help: "Automatic starts at Easy. Two rounds with everything found and no hints go up a step; a hard round goes down one.", options: [["auto", "Automatic"], ["easy", "Easy"], ["standard", "Standard"], ["hard", "Hard"], ["dense", "Dense"]] })}
            {!headset && <FollowSwitch value={value} onChange={onChange} />}
            {!headset && <Tick k="practice" id="opt-practice" title="Practise with three first.">One whole {ob.one}, and one broken on each side, to learn the rule. Turns itself off once done.</Tick>}
            <Tick k="simple" id="opt-simple" title="One plain line at the end.">With severe neglect, the {sw} of the replay may be missed too. The therapist still gets every number.</Tick>
          </div>
          <div className="flex flex-col gap-6 border-t border-border pt-7">
            <h3 className="m-0 text-[20px]">Seeing and touching</h3>
            <Tick k="dwell" id="opt-dwell" title="Look to pick.">{headset ? <>Look at a {ob.one} and hold still for {DWELL_S} seconds instead of pinching.</> : <>Rest the pointer on a {ob.one} for {DWELL_S} seconds instead of tapping.</>} For a weak or shaky hand.</Tick>
            {live && Pick({ k: "view", title: "The picture", help: "The drawing shows the table flat, from above. Each item is a button, for a screen reader or a switch.", options: [["table", "Real table"], ["drawing", "Simple drawing"]] })}
            {Pick({ k: "hand", title: "Hand they'll use", help: <>Each hand can do differently, so the report says which one it was.{headset && " In the headset the other hand then does nothing, so one that lies there and closes by itself can't press."}</>, options: [["L", "Left hand"], ["R", "Right hand"], ["either", "Either hand"]] })}
          </div>
          {!headset && <div className="flex flex-col gap-6 border-t border-border pt-7">
            <h3 className="m-0 text-[20px]">For families: feel what it's like</h3>
            {Pick({ k: "neglect", title: "Feel neglect", help: <>A rough idea, not how every person has it. <b className="font-semibold text-foreground">Mild:</b> the {sw} of whatever you look at fades, and your view keeps sliding back to the {other}. <b className="font-semibold text-foreground">Strong:</b> the {sw} half of each {ob.one} slips away too, and the bell from the {sw} is faint.</>, options: [["off", "Off"], ["mild", "Mild"], ["strong", "Strong"]] })}
          </div>}
          <div className="flex flex-col gap-6 border-t border-border pt-7">
            <h3 className="m-0 text-[20px]">For therapists</h3>
            {onFixed && (
              <div className="flex flex-col items-start gap-3 rounded-[20px] bg-surface p-4 sm:p-5">
                <p className="m-0 text-[16px] leading-normal"><b className="font-semibold">Do a check.</b> <span className="text-muted-foreground">Twenty whole ones among twenty broken ones, the same kind of table every time and no hints, so one can be laid beside the next. Every two weeks is often enough.</span></p>
                <Button id="fixed-start" type="button" variant="outline" onClick={onFixed}>Make the next one a check</Button>
              </div>
            )}
            <Tick k="adaptive" id="opt-adaptive" title="Wait at their pace.">The first hint comes after 6 quiet seconds. After that the wait follows how quickly they find things, between 3 and 12 seconds. Off: always 6.</Tick>
            {value.cueMode !== "light" && <Tick k="alertTone" id="opt-alert" title="Sometimes ring from the middle.">Every second first hint comes from straight ahead, with no light. It says "keep looking", not where. The report counts these apart.</Tick>}
            {Pick({ k: "cueMode", title: "How a hint arrives", help: <>Neglect can affect hearing too. Then a bell from the {sw} may be missed, or heard on the wrong side.{onCheck && " The sound check plays six bells and suggests which to use."}</>, options: [["both", CUE_WORDS.both], ["sound", CUE_WORDS.sound], ["light", CUE_WORDS.light]] })}
            {onCheck && <div className="-mt-2 flex flex-wrap items-center gap-3">
              <Button id="check-start" type="button" variant="outline" onClick={onCheck}><Ear />Sound check (20 seconds)</Button>
              {checked && <p id="check-result" tabIndex={-1} className="m-0 text-[16px] outline-none" data-suggested={checked.suggested}>{soundCheckWords(checked)}</p>}
            </div>}
            {!headset && <Tick k="bisect" id="opt-bisect" title="Start with line halving.">About 30 seconds: mark the middle of five lines. It shows how far their sense of "centre" has moved.</Tick>}
          </div>
        </div>
        {/* Over everything that scrolls behind it: the pictures' own buttons are lifted, and would take a tap meant for Done. On a screen
            that's hardly any height only Done stays in view, and what stands under it comes at the end. */}
        <div className={cn("sticky bottom-0 z-20 mt-auto flex flex-wrap items-center gap-3 border-t border-border bg-card px-5 py-4 sm:px-8 sideways:py-2", !usual && "zoomed:-bottom-[60px]")}>
          <Button id="settings-done" size="lg" onClick={() => onOpenChange(false)}>Done</Button>
          {!usual && <Button id="settings-usual" variant="ghost" onClick={() => onChange({ ...USUAL, practice: value.practice })}><RotateCcw />Back to the usual settings</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

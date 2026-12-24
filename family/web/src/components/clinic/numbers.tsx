// Every number of every round, a few columns at a time so nothing runs off the page. A dotted word explains itself.
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Term } from "@/components/purna/term";
import { inDays } from "@/lib/days";
import { fix, fmtDate, fmtTime, fmtWhen, signed } from "@/lib/format";
import { bisectWords, COMFORT_WORDS, CUE_WORDS, levelWords, playedOn, sessionSide, startWords } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { absoluteCoc, wentBack } from "../../../../../Assets/Scripts/Core/Metrics";
import { findsAfterHint, foundBeforeHint } from "../../../../../Assets/Scripts/Core/Report";
import { Choice } from "./parts";

type Col = { h: ReactNode; /** What it means, when the glossary hasn't got it. */ means?: string; v: (s: SessionJson) => string; words?: boolean };
const T = (slug: string, words: string) => <Term slug={slug}>{words}</Term>, of = (a: number, b: number) => `${a} of ${b}`, sec = (v: number | null) => (v === null ? "–" : `${v.toFixed(1)} s`), deg = (v: number) => `${v.toFixed(0)}°`;
const GROUPS: { id: string; name: string; cols: Col[] }[] = [
  { id: "found", name: "What was found", cols: [
    { h: "Level", v: levelWords, words: true }, { h: "Side", means: "The side being practised", v: (s) => (sessionSide(s) === "R" ? "Right" : "Left"), words: true },
    { h: "Left", v: (s) => of(s.near.leftHits, s.near.leftTotal) }, { h: "Right", v: (s) => of(s.near.rightHits, s.near.rightTotal) },
    { h: T("centre-of-cancellation", "CoC"), v: (s) => signed(s.near.coc) }, { h: "CoC, either way", means: "How far from the middle the finds sat, whichever way: 0 to 1", v: (s) => fix(absoluteCoc(s.near.coc)) },
    { h: T("egocentric-asymmetry", "Egocentric"), v: (s) => signed(s.near.egoAsym) }, { h: T("allocentric-asymmetry", "Allocentric"), v: (s) => signed(s.near.alloAsym, 0) },
    { h: "Broken, gap left", means: "Broken ones touched whose gap was on the left", v: (s) => String(s.near.fpChipLeft) }, { h: "Broken, gap right", means: "Broken ones touched whose gap was on the right", v: (s) => String(s.near.fpChipRight) }, { h: T("possible-slip", "Maybe slips"), v: (s) => String(s.near.possibleSlips ?? 0) },
  ] },
  { id: "search", name: "How they searched", cols: [
    { h: "Started in", means: "The third of the table where the first find was", v: (s) => startWords(s)?.replace(/ third.*/, "") ?? "–", words: true },
    { h: T("best-r", "Best r"), v: (s) => fix(s.near.bestR) }, { h: T("crossings", "Crossings"), v: (s) => String(s.near.crossings) }, { h: T("revisit", "Went back"), v: (s) => String(wentBack(s.near)) }, { h: "Mean step", means: "The average distance from one find to the next", v: (s) => (s.near.meanStepCm === null ? "–" : `${s.near.meanStepCm.toFixed(0)} cm`) },
    { h: T("time-by-third", "Left third"), v: (s) => sec(s.near.timeByColumnS[0]) }, { h: "Middle", means: "Seconds to find one in the middle third", v: (s) => sec(s.near.timeByColumnS[1]) }, { h: "Right third", means: "Seconds to find one in the right third", v: (s) => sec(s.near.timeByColumnS[2]) },
    { h: T("head-turn", "Turned left"), v: (s) => deg(s.head.maxLeftDeg) }, { h: "Turned right", means: "The furthest turn to the right", v: (s) => deg(s.head.maxRightDeg) }, { h: "Time to the left", means: "Share of the time turned more than 5° left", v: (s) => `${Math.round(s.head.pctTimeLeft * 100)}%` },
  ] },
  { id: "hints", name: "Hints", cols: [
    { h: T("hint", "Given by"), v: (s) => (s.settings.check ? "None in a check" : CUE_WORDS[s.settings.cueMode ?? "both"]), words: true }, { h: "Wait", means: "The wait before a hint, and where it ended if it followed their pace", v: (s) => (s.settings.check ? "–" : s.settings.adaptiveDelay && s.cues.delayEndS !== undefined ? `${s.settings.hintDelayS} to ${s.cues.delayEndS} s` : `${s.settings.hintDelayS} s`) },
    { h: "First hints", v: (s) => String(s.cues.hint1) }, { h: "Second hints", means: "The sweep of light, after the same wait again", v: (s) => String(s.cues.hint2) }, { h: "First came at", v: (s) => (typeof s.cues.firstHintS === "number" ? `${s.cues.firstHintS.toFixed(0)} s` : "–") },
    { h: "Found before it", means: "Whole ones on the side being practised, found before the first hint", v: (s) => { const b = foundBeforeHint(s); return b ? of(b.found, b.total) : "–"; } },
    { h: "Left, after a hint", v: (s) => { const a = findsAfterHint(s); return a ? of(a.left, a.leftHits) : "–"; } }, { h: "Right, after a hint", v: (s) => { const a = findsAfterHint(s); return a ? of(a.right, a.rightHits) : "–"; } },
  ] },
  { id: "round", name: "The round", cols: [
    { h: "Played on", v: (s) => ({ browser: "Screen", headset: "Headset", glasses: "Glasses" })[playedOn(s)], words: true }, { h: "Length", means: "Without pauses, with any warm-up", v: (s) => `${s.durationS.toFixed(0)} s` }, { h: "Ended", v: (s) => ({ complete: "All found", timeout: "Time ran out", finish: "By hand" })[s.near.endedBy], words: true },
    { h: "Pauses", v: (s) => String(s.rest?.pauses ?? 0) }, { h: "Hand unseen", means: "How often a headset couldn’t see a hand and asked for it. The round waits meanwhile", v: (s) => (playedOn(s) === "browser" ? "–" : String(s.hand?.asked ?? 0)) }, { h: T("line-halving", "Line halving"), v: (s) => (s.bisection ? bisectWords(s.bisection.meanDevPct) : "–"), words: true }, { h: T("comfort-check", "Felt"), v: (s) => (s.comfort ? COMFORT_WORDS[s.comfort] : "–"), words: true },
  ] },
];

/** Rounds the table begins with: the latest few sittings. */
const FIRST = 24;

export function Numbers({ sessions, show, onSee }: { /** Newest first. */ sessions: SessionJson[]; show: string; onSee: (round: string) => void }) {
  const [group, setGroup] = useState("found"), g = GROUPS.find((x) => x.id === group)!, [all, setAll] = useState(false);
  // Several on one day are told apart by the time.
  const several = new Set(inDays(sessions).filter((d) => d.rounds.length > 1).flatMap((d) => d.rounds)), shown = all ? sessions : sessions.slice(0, FIRST);
  return (
    <div>
      <Choice name="numbers" legend="Which numbers" quiet value={group} options={GROUPS.map((x) => [x.id, x.name])} onChange={setGroup} className="mb-4" />
      <div role="region" aria-label={`${g.name}, every round. Scrolls sideways on a small screen.`} tabIndex={0} className="cn-scroll">
        <table id="table" className="cn-table">
          <caption className="sr-only">{g.name}, newest round first. A date opens that search.</caption>
          <thead><tr><th scope="col">Round</th>{g.cols.map((c, i) => <th key={i} scope="col" title={c.means} className={cn(c.words && "cn-words")}>{c.h}{c.means && <span className="sr-only">. {c.means}</span>}</th>)}</tr></thead>
          <tbody>
            {shown.map((s) => (
              <tr key={s.sessionId} aria-current={s.sessionId === show || undefined}>
                <th scope="row"><button type="button" className="open-session" title={fmtWhen(s.startedAt)} onClick={() => onSee(s.sessionId)}>{fmtDate(s.startedAt)}{several.has(s) && <span className="ml-1.5 text-muted-foreground">{fmtTime(s.startedAt)}</span>}</button></th>
                {g.cols.map((c, i) => <td key={i} className={cn(c.words && "cn-words")}>{c.v(s)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length < sessions.length && <Button id="numbers-all" variant="outline" className="mt-4" onClick={() => setAll(true)}>Show all {sessions.length} rounds</Button>}
      <dl className="m-0 mt-4 grid gap-x-10 gap-y-1.5 text-[15px] text-muted-foreground md:grid-cols-2 2xl:grid-cols-3">
        {g.cols.filter((c) => c.means).map((c, i) => <div key={i} className="flex gap-2"><dt className="font-semibold whitespace-nowrap text-foreground">{c.h}</dt><dd className="m-0">{c.means}</dd></div>)}
      </dl>
      <p className="m-0 mt-3 text-[15.5px]">Dotted words open their meaning. <a href="/docs/measures">Every definition and formula</a></p>
    </div>
  );
}

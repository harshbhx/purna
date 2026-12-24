// "How can anyone miss half a plate?" Fifteen seconds that answer it. Count the berries on the right; meanwhile four things
// on the left leave the table, slowly enough that most people don't see them go. Then they're shown where they were.
//
// It isn't what neglect is like for everyone, and the words say so: attention went to one side, and the other side
// changed without anyone hiding it.
import { useEffect, useRef, useState } from "react";
import { Cut } from "@/components/site/cut";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { GONE_IDS, type GoneId } from "@/lib/site-text";
import { cn } from "@/lib/utils";

type Step = "ready" | "count" | "ask" | "shown";
/** How many berries there are, and the answers offered. */
export const BERRIES = 11, ANSWERS = [10, 11, 12] as const;
/** When each thing starts to go (ms after the start), and when the question comes. */
const LEAVES: Record<GoneId, number> = { phone: 2400, tea: 4600, pills: 7000, glasses: 9200 }, ASK = 12600;

/** Where things lie on the table, in percent of its width and height: across, down, how wide, and how far it's turned. */
const PLACES: Record<GoneId, { x: number; y: number; w: number; r: number; cut: "mug" | "glasses" | "pills" | "phone" }> = {
  tea: { x: 36, y: 27, w: 20, r: 0, cut: "mug" }, glasses: { x: 14, y: 22, w: 21, r: -7, cut: "glasses" }, pills: { x: 37, y: 74, w: 8.6, r: 9, cut: "pills" }, phone: { x: 14.5, y: 67, w: 12.4, r: -6, cut: "phone" },
};
const BERRIES_OF = ["berry", "berry2", "berry3"] as const;
/** The berries roll about a little, so they have to be watched: where each one starts, in percent of the bowl's side. */
const BOWL: [number, number][] = [[50, 24], [68, 32], [31, 34], [50, 43], [75, 51], [25, 53], [41, 58], [59, 61], [70, 71], [32, 73], [50, 78]];

export function Notice() {
  const { t } = useSite(), n = t.notice, calm = useReducedMotion();
  const [step, setStep] = useState<Step>("ready"), [gone, setGone] = useState<ReadonlySet<GoneId>>(new Set()), [answer, setAnswer] = useState<number | null>(null);
  const timers = useRef<number[]>([]), ask = useRef<HTMLParagraphElement>(null), told = useRef<HTMLParagraphElement>(null);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);
  useEffect(() => { if (step === "ask") ask.current?.focus({ preventScroll: true }); if (step === "shown") told.current?.focus({ preventScroll: true }); }, [step]);

  function start() {
    stop();
    setAnswer(null);
    setGone(new Set());
    setStep("count");
    for (const id of GONE_IDS) timers.current.push(window.setTimeout(() => setGone((g) => new Set(g).add(id)), LEAVES[id]));
    timers.current.push(window.setTimeout(() => setStep("ask"), ASK));
  }
  const say = (k: number) => { stop(); setGone(new Set(GONE_IDS)); setAnswer(k); setStep("shown"); };
  const shown = step === "shown";
  return (
    <div id="notice" data-step={step} className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[1.55fr_1fr]">
      <div role="img" aria-label={n.picture} className="relative aspect-[4/3] overflow-clip rounded-3xl bg-white sm:aspect-[8/5] md:rounded-[40px] dark:bg-[#efe6f7]">
        {/* Linen: two fine sets of stripes across each other. */}
        <div aria-hidden="true" className="absolute inset-0 opacity-60 [background:repeating-linear-gradient(90deg,transparent_0_5px,rgb(91_47_143/0.035)_5px_6px),repeating-linear-gradient(0deg,transparent_0_5px,rgb(91_47_143/0.035)_5px_6px)]" />
        {GONE_IDS.map((id, i) => {
          const p = PLACES[id], away = gone.has(id);
          return (
            <div key={id} className="absolute -translate-1/2" style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%` }}>
              <div style={{ rotate: `${p.r}deg` }} className={cn("transition-opacity ease-linear", step === "count" || step === "ask" ? "duration-[2100ms]" : "duration-500", away && !shown && "opacity-0", shown && "opacity-30 grayscale")}><Cut name={p.cut} sizes="(min-width: 1024px) 16vw, 24vw" className="w-full" /></div>
              {shown && <span aria-hidden="true" className="absolute top-1/2 left-1/2 -translate-1/2 animate-[fade-in_400ms_ease-out_both] rounded-full bg-[#2a1140] px-3 py-1.5 text-[clamp(13px,1.3vw,18px)] leading-tight font-semibold whitespace-nowrap text-white" style={{ animationDelay: `${300 + i * 260}ms` }}>{n.names[id]}</span>}
            </div>
          );
        })}
        <div className="absolute top-1/2 left-[74%] w-[41%] -translate-1/2">
          <Cut name="bowl" sizes="(min-width: 1024px) 30vw, 45vw" className="w-full" />
          {BOWL.map(([x, y], i) => (
            <div key={i} className="absolute w-[11.5%] -translate-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
              <div className={cn(step === "count" && !calm && "berry-rolls")} style={{ animationDelay: `${-i * 0.73}s`, animationDuration: `${3.6 + (i % 4) * 0.7}s` }}><Cut name={BERRIES_OF[i % 3]} sizes="90px" className="w-full" /></div>
            </div>
          ))}
        </div>
      </div>
      <div className="min-h-[8.75rem] lg:min-h-0" aria-live="polite">
        {step === "ready" && (
          <>
            <p className="display m-0 text-[clamp(30px,3.2vw,44px)]">{n.task}</p>
            <Button size="xl" className="mt-7" onClick={start}>{n.start}</Button>
          </>
        )}
        {step === "count" && <p className="display m-0 text-[clamp(30px,3.2vw,44px)]">{n.during}</p>}
        {step === "ask" && (
          <>
            <p ref={ask} tabIndex={-1} className="display m-0 text-[clamp(30px,3.2vw,44px)] outline-none">{n.ask}</p>
            <div className="mt-7 flex flex-wrap gap-3">{ANSWERS.map((k) => <Button key={k} size="xl" variant="outline" className="min-w-20 px-6 tabular-nums" onClick={() => say(k)}>{k}</Button>)}</div>
          </>
        )}
        {shown && (
          <>
            <p ref={told} tabIndex={-1} className="m-0 text-[20px] outline-none">{answer === BERRIES ? n.right : n.wrong}</p>
            <p className="display m-0 mt-3 text-[clamp(28px,2.9vw,40px)] leading-[1.08] text-balance">{n.gone}</p>
            <p className="m-0 mt-5 max-w-[44ch] text-[19px] text-muted-foreground">{n.explain}</p>
            <Button size="lg" variant="outline" className="mt-7" onClick={start}>{n.again}</Button>
          </>
        )}
      </div>
    </div>
  );
}

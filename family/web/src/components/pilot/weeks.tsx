// One person's four weeks, as a line a family could follow with a finger: from the clinic, ten petals at home, and back.
// Wide screens see the whole line at once. On a phone it runs off the right edge and comes in again on the left, like
// writing. The drawing says nothing the words don't, so screen readers get only the words.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { H2, Lede, Panel, useSeen } from "@/components/site/parts";
import { flowerLine } from "./line";
import { PAPER } from "./on-paper";
import { N, WEEKS } from "./plan";
import { Before, Four, One, Phone } from "./things";

/** The flower's own box. The columns beside it are measured in the same units, so the line meets itself exactly. */
const W = 520, H = 642, CX = W / 2, CY = 262, R = 246, GROUND = 610, LINE = 7;
/** How wide the four columns are, next to each other. */
const COLS = [0.82, 1.06, 2.06, 1.06], unit = W / COLS[2];
const WIDE = flowerLine({ cx: CX, cy: CY, r: R, ground: GROUND, from: -(COLS[0] + COLS[1]) * unit + 11, to: W + COLS[3] * unit - 6, width: LINE });
const TALL = flowerLine({ cx: CX, cy: CY, r: R, ground: GROUND, from: -700, to: W + 700, width: LINE });
/** Seconds the line takes to draw itself, and how much of that is the way to the flower and the way back. */
const DRAWS = 5.4, IN = 0.13, OUT = 0.1;

/** A piece of the ground with the things on it, for the stacked version. `end`: where the line stops. */
function Piece({ children, side }: { children: ReactNode; side: "start" | "end" }) {
  return (
    <div aria-hidden="true" className="relative h-[132px] xl:hidden">
      <span className={cn("absolute bottom-[11.5px] h-[7px] rounded-full bg-marigold [print-color-adjust:exact]", side === "start" ? "-right-16 left-[11px] md:-right-24" : "right-6 -left-16 md:-left-24")} />
      <svg viewBox="0 -117 270 132" className="absolute bottom-0 left-0 block h-[132px] w-[270px] overflow-visible">{children}</svg>
    </div>
  );
}

function Flower({ draws, hidden }: { draws: boolean; hidden: boolean }) {
  // What stands on the way back comes when the line gets there, so nothing stands on air.
  const late = (at: number): CSSProperties | undefined => (draws ? { animation: "fade-in .5s ease-out both", animationDelay: `${(DRAWS * at).toFixed(2)}s` } : hidden ? { opacity: 0 } : undefined);
  const line = (d: string, className: string) => <path d={d} pathLength={1} className={className} fill="none" stroke="var(--marigold)" strokeWidth={LINE} strokeLinecap="round" strokeLinejoin="round" style={draws ? { strokeDasharray: 1, animation: `draw-thread ${DRAWS}s linear both` } : hidden ? { opacity: 0 } : undefined} />;
  const after = (i: number): CSSProperties | undefined => (draws ? { animation: "fade-in .5s ease-out both", animationDelay: `${(DRAWS * (IN + ((1 - IN - OUT) * (i + 0.86)) / N.sessions)).toFixed(2)}s` } : hidden ? { opacity: 0 } : undefined);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="mx-auto block h-auto w-full max-w-[520px] overflow-visible xl:max-w-none">
      {TALL.petals.map((p, i) => (
        <g key={p.n} style={after(i)}>
          <path d={TALL.inner} transform={`translate(${CX} ${CY}) rotate(${p.angle})`} fill={p.week === 2 ? "var(--marigold)" : "#ffffff"} />
          <text x={p.x} y={p.y} dy=".35em" textAnchor="middle" fill="#2a1140" style={{ font: "800 34px var(--font-display)" }}>{p.n}</text>
        </g>
      ))}
      {line(TALL.d, "xl:hidden")}{line(WIDE.d, "hidden xl:block")}
      <g transform={`translate(0 ${GROUND - LINE / 2})`}><g transform={`translate(${CX - 112} 0)`}><Phone /></g><g style={late(1 - OUT)}><g transform={`translate(${CX + 112} 0)`}><Phone /></g></g></g>
      {(["Week 2", "Week 3"] as const).map((t, i) => <text key={t} x={i ? W - 2 : 2} y={GROUND - 26} textAnchor={i ? "end" : "start"} style={i ? late(1 - OUT) : undefined} className="fill-night-muted text-[28px] font-semibold md:text-[19px]">{t}</text>)}
      {/* On a wide screen the rest of the line is drawn from here too, in the same units. */}
      <g className="hidden xl:block" transform={`translate(0 ${GROUND})`}>
        <g transform={`translate(${-(COLS[0] + COLS[1]) * unit} 0)`}><Before thick={LINE} /></g><g transform={`translate(${-COLS[1] * unit} 0)`}><One thick={LINE} /></g><g style={late(1 - OUT * 0.5)}><g transform={`translate(${W} 0)`}><Four thick={LINE} /></g></g>
      </g>
    </svg>
  );
}

const TOTALS = [[N.clinicVisits, "visits to the clinic"], [N.sessions, "sessions at home"], [N.calls, "phone calls"]] as const;

/** The columns beside the flower start as far down as the flower is tall. */
const drop = (col: number) => ({ "--drop": `${((COLS[2] / COLS[col]) * (H / W) * 100).toFixed(2)}%` }) as CSSProperties;

export function Weeks() {
  const still = useReducedMotion(), [ref, seen] = useSeen<HTMLDivElement>("-24% 0px"), [armed, setArmed] = useState(false);
  // The line draws itself once, the first time it's reached. Without scripts, or for someone who asked for less motion, it's simply there.
  useEffect(() => {
    if (!still && ref.current && ref.current.getBoundingClientRect().top > window.innerHeight * 0.7) setArmed(true);
    const whole = () => setArmed(false);                         // nobody prints half a flower
    window.addEventListener("beforeprint", whole);
    return () => window.removeEventListener("beforeprint", whole);
  }, [still, ref]);
  const words = (w: (typeof WEEKS)[number]) => <><h3 className="display m-0 text-[27px] leading-none">{w.when}</h3><p className="m-0 mt-1.5 text-[17px] font-semibold text-marigold print:text-[#5b2f8f]">{w.where}</p><p className="m-0 mt-2.5 max-w-[40ch] text-[18px] leading-[1.5] text-night-muted">{w.what}</p></>;
  return (
    <Panel on="night" id="weeks" labelledBy="weeks-h" inner="!pb-0 xl:relative" className={PAPER}>
      <div className="xl:absolute xl:top-24 xl:left-11 xl:w-[430px]">
        <H2 id="weeks-h">One person’s four weeks</H2>
        <Lede className="mt-6">Follow the line. It leaves the clinic, makes one petal for each session at home, and comes back.</Lede>
      </div>
      <dl className="m-0 mt-10 grid max-w-[560px] grid-cols-3 gap-x-5 xl:absolute xl:top-24 xl:right-11 xl:mt-0 xl:w-[226px] xl:grid-cols-1 xl:gap-y-6">
        {TOTALS.map(([n, t]) => <div key={t} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-[18px] leading-tight text-night-muted">{t}</dt><dd className="display m-0 text-[58px] leading-[.95]">{n}</dd></div>)}
      </dl>
      <ol className="m-0 mt-14 grid list-none gap-y-14 p-0 md:grid-cols-2 xl:mt-0 xl:grid-cols-[0.82fr_1.06fr_2.06fr_1.06fr]">
        <li style={drop(0)} className="xl:pt-(--drop) xl:pr-6"><Piece side="start"><Before thick={LINE} /></Piece><div className="mt-5">{words(WEEKS[0])}</div></li>
        <li style={drop(1)} className="xl:pt-(--drop) xl:pr-6"><Piece side="start"><One thick={LINE} /></Piece><div className="mt-5">{words(WEEKS[1])}</div></li>
        <li className="md:col-span-2 xl:col-span-1"><div ref={ref}><Flower draws={armed && seen} hidden={armed && !seen} /></div><div className="mx-auto mt-5 max-w-[520px] xl:max-w-[430px]">{words(WEEKS[2])}</div></li>
        <li style={drop(3)} className="xl:pt-(--drop)"><Piece side="end"><Four thick={LINE} /></Piece><div className="mt-5">{words(WEEKS[3])}</div></li>
      </ol>
      <p className="relative m-0 mt-14 pt-5 pb-14 text-[18px] text-night-muted before:absolute before:inset-x-[-50vw] before:top-0 before:h-[3px] before:bg-night-line md:pb-16">Their usual care goes on underneath all of it, unchanged. They can leave the line at any point, without giving a reason.</p>
    </Panel>
  );
}
